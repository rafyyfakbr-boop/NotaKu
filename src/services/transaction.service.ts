import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { calculateTransactionTotals } from "@/lib/money";
import {
  transactionFormSchema,
  type TransactionFormInput,
} from "@/schemas/transaction.schema";
import { generateNextInvoiceNumber } from "@/services/invoice-number.service";
import {
  PAYMENT_METHODS,
  TRANSACTION_STATUSES,
  type PaymentMethod,
  type TransactionDTO,
  type TransactionStatus,
} from "@/types";

type TransactionWithItems = Prisma.TransactionGetPayload<{
  include: { items: true };
}>;

export class TransactionServiceError extends Error {
  public readonly code: string;

  constructor(message: string, code = "TRANSACTION_ERROR") {
    super(message);
    this.name = "TransactionServiceError";
    this.code = code;
  }
}

function normalizePaymentMethod(value: string): PaymentMethod {
  if ((PAYMENT_METHODS as readonly string[]).includes(value)) {
    return value as PaymentMethod;
  }
  return "CASH";
}

function normalizeStatus(value: string): TransactionStatus {
  if ((TRANSACTION_STATUSES as readonly string[]).includes(value)) {
    return value as TransactionStatus;
  }
  return "COMPLETED";
}

export function serializeTransaction(tx: TransactionWithItems): TransactionDTO {
  return {
    id: tx.id,
    invoiceNumber: tx.invoiceNumber,
    customerName: tx.customerName,
    customerAddress: tx.customerAddress,
    transactionDate: tx.transactionDate.toISOString(),
    subtotal: Number(tx.subtotal.toString()),
    discount: Number(tx.discount.toString()),
    tax: Number(tx.tax.toString()),
    total: Number(tx.total.toString()),
    totalQuantity: Number(tx.totalQuantity.toString()),
    paymentMethod: normalizePaymentMethod(tx.paymentMethod),
    notes: tx.notes,
    status: normalizeStatus(tx.status),
    items: tx.items.map((item) => ({
      id: item.id,
      itemName: item.itemName,
      quantity: Number(item.quantity.toString()),
      unit: item.unit,
      unitPrice: Number(item.unitPrice.toString()),
      subtotal: Number(item.subtotal.toString()),
    })),
    createdAt: tx.createdAt.toISOString(),
    updatedAt: tx.updatedAt.toISOString(),
  };
}

function parseTransactionDate(dateInput: string): Date {
  // Jika format YYYY-MM-DD dari input[type="date"], gabungkan dengan jam saat ini
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const now = new Date();
    const parts = dateInput.split("-");
    const year = Number(parts[0]);
    const month = Number(parts[1]) - 1;
    const day = Number(parts[2]);
    return new Date(
      year,
      month,
      day,
      now.getHours(),
      now.getMinutes(),
      now.getSeconds()
    );
  }

  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) {
    throw new TransactionServiceError("Tanggal transaksi tidak valid", "INVALID_DATE");
  }
  return parsed;
}

export async function createTransaction(
  rawInput: TransactionFormInput
): Promise<TransactionDTO> {
  const parsed = transactionFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstMessage =
      parsed.error.issues[0]?.message ?? "Data transaksi tidak valid";
    throw new TransactionServiceError(firstMessage, "VALIDATION_ERROR");
  }

  const data = parsed.data;
  const txDate = parseTransactionDate(data.transactionDate);

  // Hitung ulang seluruh total di server menggunakan Decimal untuk mencegah manipulasi / floating-point error
  const calculation = calculateTransactionTotals(
    data.items.map((item) => ({
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    })),
    data.discount,
    data.tax
  );

  if (calculation.discount.greaterThan(calculation.subtotal)) {
    throw new TransactionServiceError(
      "Diskon tidak boleh melebihi subtotal transaksi",
      "INVALID_DISCOUNT"
    );
  }

  const customInvoice = data.invoiceNumber?.trim() || null;
  const maxRetries = customInvoice ? 1 : 5;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const created = await prisma.$transaction(async (tx) => {
        const invoiceNumber =
          customInvoice ?? (await generateNextInvoiceNumber(tx, txDate, attempt));

        const createdTx = await tx.transaction.create({
          data: {
            invoiceNumber,
            customerName: data.customerName?.trim() || null,
            customerAddress: data.customerAddress?.trim() || null,
            transactionDate: txDate,
            subtotal: new Prisma.Decimal(calculation.subtotal.toFixed(2)),
            discount: new Prisma.Decimal(calculation.discount.toFixed(2)),
            tax: new Prisma.Decimal(calculation.tax.toFixed(2)),
            total: new Prisma.Decimal(calculation.total.toFixed(2)),
            totalQuantity: new Prisma.Decimal(calculation.totalQuantity.toFixed(3)),
            paymentMethod: data.paymentMethod,
            notes: data.notes?.trim() || null,
            status: "COMPLETED",
            items: {
              create: data.items.map((item, idx) => {
                const calcItem = calculation.items[idx];
                if (!calcItem) {
                  throw new TransactionServiceError(
                    "Gagal memproses item transaksi",
                    "ITEM_CALC_ERROR"
                  );
                }

                return {
                  itemName: item.itemName.trim(),
                  quantity: new Prisma.Decimal(calcItem.quantity.toFixed(3)),
                  unit: item.unit.trim(),
                  unitPrice: new Prisma.Decimal(calcItem.unitPrice.toFixed(2)),
                  subtotal: new Prisma.Decimal(calcItem.subtotal.toFixed(2)),
                };
              }),
            },
          },
          include: {
            items: {
              orderBy: { createdAt: "asc" },
            },
          },
        });

        return createdTx;
      });

      return serializeTransaction(created);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        if (customInvoice) {
          throw new TransactionServiceError(
            `Nomor nota "${customInvoice}" sudah digunakan. Silakan gunakan nomor lain.`,
            "DUPLICATE_INVOICE"
          );
        }
        // Nomor otomatis bentrok — ulangi dengan offset berikutnya
        continue;
      }

      if (error instanceof TransactionServiceError) {
        throw error;
      }

      throw new TransactionServiceError(
        "Gagal menyimpan transaksi ke database. Silakan coba lagi.",
        "DB_ERROR"
      );
    }
  }

  throw new TransactionServiceError(
    "Gagal membuat nomor nota unik setelah beberapa percobaan. Silakan coba lagi.",
    "INVOICE_GENERATION_FAILED"
  );
}

export async function getTransactionById(id: string): Promise<TransactionDTO | null> {
  const tx = await prisma.transaction.findUnique({
    where: { id },
    include: {
      items: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!tx) {
    return null;
  }

  return serializeTransaction(tx);
}

