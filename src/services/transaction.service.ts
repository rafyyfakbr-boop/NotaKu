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
      const created = await prisma.$transaction(
        async (tx) => {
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
        },
        { maxWait: 10000, timeout: 15000 }
      );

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

      console.error("[createTransaction] Database error:", error);

      const detail =
        process.env.NODE_ENV !== "production" && error instanceof Error
          ? ` Detail: ${error.message}`
          : "";

      throw new TransactionServiceError(
        `Gagal menyimpan transaksi ke database. Silakan coba lagi.${detail}`,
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

export interface TransactionListFilters {
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  paymentMethod?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface TransactionListResult {
  items: TransactionDTO[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

function buildDateRangeFilter(dateFrom?: string, dateTo?: string): Prisma.DateTimeFilter | undefined {
  const filter: Prisma.DateTimeFilter = {};

  if (dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
    const [y, m, d] = dateFrom.split("-").map(Number);
    if (y && m && d) {
      filter.gte = new Date(y, m - 1, d, 0, 0, 0, 0);
    }
  }

  if (dateTo && /^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
    const [y, m, d] = dateTo.split("-").map(Number);
    if (y && m && d) {
      filter.lte = new Date(y, m - 1, d, 23, 59, 59, 999);
    }
  }

  return Object.keys(filter).length > 0 ? filter : undefined;
}

export async function listTransactions(
  filters: TransactionListFilters = {}
): Promise<TransactionListResult> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 15));

  const where: Prisma.TransactionWhereInput = {};

  const search = filters.search?.trim();
  if (search) {
    where.OR = [
      { invoiceNumber: { contains: search, mode: "insensitive" } },
      { customerName: { contains: search, mode: "insensitive" } },
    ];
  }

  const dateRange = buildDateRangeFilter(filters.dateFrom, filters.dateTo);
  if (dateRange) {
    where.transactionDate = dateRange;
  }

  if (
    filters.paymentMethod &&
    (PAYMENT_METHODS as readonly string[]).includes(filters.paymentMethod)
  ) {
    where.paymentMethod = filters.paymentMethod;
  }

  if (
    filters.status &&
    (TRANSACTION_STATUSES as readonly string[]).includes(filters.status)
  ) {
    where.status = filters.status;
  }

  const [totalCount, rows] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      include: {
        items: {
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: [{ transactionDate: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return {
    items: rows.map(serializeTransaction),
    totalCount,
    page,
    pageSize,
    totalPages,
  };
}

export async function updateTransaction(
  id: string,
  rawInput: TransactionFormInput
): Promise<TransactionDTO> {
  const parsed = transactionFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstMessage =
      parsed.error.issues[0]?.message ?? "Data transaksi tidak valid";
    throw new TransactionServiceError(firstMessage, "VALIDATION_ERROR");
  }

  const existing = await prisma.transaction.findUnique({
    where: { id },
    select: { id: true, status: true, transactionDate: true },
  });

  if (!existing) {
    throw new TransactionServiceError("Transaksi tidak ditemukan", "NOT_FOUND");
  }

  if (existing.status === "CANCELLED") {
    throw new TransactionServiceError(
      "Transaksi yang sudah dibatalkan tidak dapat diubah",
      "ALREADY_CANCELLED"
    );
  }

  const data = parsed.data;
  const txDate = parseTransactionDate(data.transactionDate);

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

  // Update transaksi secara atomic tanpa menghapus record transaksi (nomor nota tetap terjaga)
  const updated = await prisma.$transaction(
    async (tx) => {
      await tx.transactionItem.deleteMany({
        where: { transactionId: id },
      });

      return tx.transaction.update({
        where: { id },
        data: {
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
    },
    { maxWait: 10000, timeout: 15000 }
  );

  return serializeTransaction(updated);
}

export async function cancelTransaction(id: string): Promise<TransactionDTO> {
  const existing = await prisma.transaction.findUnique({
    where: { id },
    select: { id: true, status: true },
  });

  if (!existing) {
    throw new TransactionServiceError("Transaksi tidak ditemukan", "NOT_FOUND");
  }

  if (existing.status === "CANCELLED") {
    throw new TransactionServiceError(
      "Transaksi ini sudah dibatalkan sebelumnya",
      "ALREADY_CANCELLED"
    );
  }

  const cancelled = await prisma.transaction.update({
    where: { id },
    data: { status: "CANCELLED" },
    include: {
      items: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  return serializeTransaction(cancelled);
}

export async function deleteTransaction(
  id: string
): Promise<{ id: string; invoiceNumber: string }> {
  const existing = await prisma.transaction.findUnique({
    where: { id },
    select: { id: true, invoiceNumber: true },
  });

  if (!existing) {
    throw new TransactionServiceError("Transaksi tidak ditemukan", "NOT_FOUND");
  }

  // Relasi TransactionItem menggunakan onDelete: Cascade sehingga item ikut terhapus atomic
  await prisma.transaction.delete({
    where: { id },
  });

  return existing;
}

