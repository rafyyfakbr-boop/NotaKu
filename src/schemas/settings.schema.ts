import { z } from "zod";
import { PAPER_SIZES } from "@/types";

export const storeSettingsSchema = z.object({
  storeName: z
    .string()
    .trim()
    .min(1, "Nama toko wajib diisi")
    .max(120, "Nama toko maksimal 120 karakter"),
  address: z.string().trim().max(300, "Alamat maksimal 300 karakter"),
  phone: z.string().trim().max(40, "Nomor telepon maksimal 40 karakter"),
  logo: z
    .string()
    .trim()
    .max(800_000, "Ukuran gambar logo terlalu besar (maksimal ~500 KB)"),
  bankName: z.string().trim().max(40, "Nama bank maksimal 40 karakter"),
  bankAccountNumber: z
    .string()
    .trim()
    .max(60, "Nomor rekening maksimal 60 karakter"),
  bankAccountHolder: z
    .string()
    .trim()
    .max(100, "Nama pemilik rekening maksimal 100 karakter"),
  digitalPaymentName: z
    .string()
    .trim()
    .max(40, "Nama dompet digital maksimal 40 karakter"),
  digitalPaymentNumber: z
    .string()
    .trim()
    .max(60, "Nomor dompet digital maksimal 60 karakter"),
  digitalPaymentHolder: z
    .string()
    .trim()
    .max(100, "Nama pemilik akun maksimal 100 karakter"),
  receiptFooter: z.string().trim().max(300, "Footer nota maksimal 300 karakter"),
  paperSize: z.enum(PAPER_SIZES, {
    errorMap: () => ({ message: "Ukuran kertas tidak valid" }),
  }),
});

export type StoreSettingsInput = z.infer<typeof storeSettingsSchema>;

