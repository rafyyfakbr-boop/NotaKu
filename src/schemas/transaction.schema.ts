import { z } from "zod";
import { PAYMENT_METHODS } from "@/types";
import { calculateTransactionTotals } from "@/lib/money";

export const transactionItemSchema = z.object({
  itemName: z
    .string()
    .trim()
    .min(1, "Nama barang wajib diisi")
    .max(200, "Nama barang maksimal 200 karakter"),
  quantity: z
    .number({ invalid_type_error: "Qty harus berupa angka" })
    .positive("Qty harus lebih dari 0")
    .max(1_000_000, "Qty terlalu besar"),
  unit: z
    .string()
    .trim()
    .min(1, "Satuan wajib diisi")
    .max(30, "Satuan maksimal 30 karakter"),
  unitPrice: z
    .number({ invalid_type_error: "Harga satuan harus berupa angka" })
    .min(0, "Harga satuan tidak boleh negatif")
    .max(1_000_000_000_000, "Harga satuan terlalu besar"),
});

export const transactionFormSchema = z
  .object({
    invoiceNumber: z
      .string()
      .trim()
      .max(50, "Nomor nota maksimal 50 karakter")
      .optional(),
    transactionDate: z
      .string()
      .min(1, "Tanggal transaksi wajib diisi")
      .refine((value) => !Number.isNaN(Date.parse(value)), {
        message: "Format tanggal tidak valid",
      }),
    customerName: z
      .string()
      .trim()
      .max(120, "Nama pelanggan maksimal 120 karakter"),
    customerAddress: z
      .string()
      .trim()
      .max(250, "Alamat pelanggan maksimal 250 karakter"),
    notes: z
      .string()
      .trim()
      .max(500, "Catatan maksimal 500 karakter"),
    discount: z
      .number({ invalid_type_error: "Diskon harus berupa angka" })
      .min(0, "Diskon tidak boleh negatif"),
    tax: z
      .number({ invalid_type_error: "Pajak harus berupa angka" })
      .min(0, "Pajak tidak boleh negatif"),
    paymentMethod: z.enum(PAYMENT_METHODS, {
      errorMap: () => ({ message: "Metode pembayaran tidak valid" }),
    }),
    items: z
      .array(transactionItemSchema)
      .min(1, "Minimal harus ada 1 item barang dalam transaksi")
      .max(200, "Maksimal 200 item per transaksi"),
  })
  .superRefine((data, ctx) => {
    const calculated = calculateTransactionTotals(data.items, data.discount, data.tax);

    if (calculated.discount.greaterThan(calculated.subtotal)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["discount"],
        message: "Diskon tidak boleh melebihi subtotal transaksi",
      });
    }

    if (calculated.total.isNegative()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["discount"],
        message: "Total pembayaran tidak boleh bernilai negatif",
      });
    }
  });

export type TransactionItemInput = z.infer<typeof transactionItemSchema>;
export type TransactionFormInput = z.infer<typeof transactionFormSchema>;
