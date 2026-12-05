import { prisma } from "@/lib/prisma";
import {
  storeSettingsSchema,
  type StoreSettingsInput,
} from "@/schemas/settings.schema";
import { PAPER_SIZES, type PaperSize, type StoreSettingsDTO } from "@/types";

const DEFAULT_STORE_ID = "default-store";

function normalizePaperSize(value: string): PaperSize {
  if ((PAPER_SIZES as readonly string[]).includes(value)) {
    return value as PaperSize;
  }
  return "80mm";
}

export async function getStoreSettings(): Promise<StoreSettingsDTO> {
  let settings = await prisma.storeSettings.findFirst({
    orderBy: { createdAt: "asc" },
  });

  if (!settings) {
    settings = await prisma.storeSettings.create({
      data: {
        id: DEFAULT_STORE_ID,
        storeName: "NotaKu Store",
        paperSize: "80mm",
        receiptFooter: "Terima kasih atas kunjungan Anda.",
      },
    });
  }

  return {
    id: settings.id,
    storeName: settings.storeName,
    address: settings.address,
    phone: settings.phone,
    logo: settings.logo,
    bankName: settings.bankName,
    bankAccountNumber: settings.bankAccountNumber,
    bankAccountHolder: settings.bankAccountHolder,
    digitalPaymentName: settings.digitalPaymentName,
    digitalPaymentNumber: settings.digitalPaymentNumber,
    digitalPaymentHolder: settings.digitalPaymentHolder,
    receiptFooter: settings.receiptFooter,
    paperSize: normalizePaperSize(settings.paperSize),
  };
}

export async function updateStoreSettings(
  rawInput: StoreSettingsInput
): Promise<StoreSettingsDTO> {
  const parsed = storeSettingsSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Data pengaturan tidak valid");
  }

  const data = parsed.data;
  const existing = await prisma.storeSettings.findFirst({
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });

  const payload = {
    storeName: data.storeName.trim(),
    address: data.address.trim() || null,
    phone: data.phone.trim() || null,
    logo: data.logo.trim() || null,
    bankName: data.bankName.trim() || null,
    bankAccountNumber: data.bankAccountNumber.trim() || null,
    bankAccountHolder: data.bankAccountHolder.trim() || null,
    digitalPaymentName: data.digitalPaymentName.trim() || null,
    digitalPaymentNumber: data.digitalPaymentNumber.trim() || null,
    digitalPaymentHolder: data.digitalPaymentHolder.trim() || null,
    receiptFooter: data.receiptFooter.trim() || null,
    paperSize: data.paperSize,
  };

  const saved = existing
    ? await prisma.storeSettings.update({
        where: { id: existing.id },
        data: payload,
      })
    : await prisma.storeSettings.create({
        data: {
          id: DEFAULT_STORE_ID,
          ...payload,
        },
      });

  return {
    id: saved.id,
    storeName: saved.storeName,
    address: saved.address,
    phone: saved.phone,
    logo: saved.logo,
    bankName: saved.bankName,
    bankAccountNumber: saved.bankAccountNumber,
    bankAccountHolder: saved.bankAccountHolder,
    digitalPaymentName: saved.digitalPaymentName,
    digitalPaymentNumber: saved.digitalPaymentNumber,
    digitalPaymentHolder: saved.digitalPaymentHolder,
    receiptFooter: saved.receiptFooter,
    paperSize: normalizePaperSize(saved.paperSize),
  };
}

