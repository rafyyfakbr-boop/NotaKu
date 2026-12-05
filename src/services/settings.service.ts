import { prisma } from "@/lib/prisma";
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

