import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEFAULT_STORE_ID = "default-store";

async function main() {
  // 1. Seed default StoreSettings (idempotent)
  await prisma.storeSettings.upsert({
    where: { id: DEFAULT_STORE_ID },
    update: {},
    create: {
      id: DEFAULT_STORE_ID,
      storeName: "NotaKu Store",
      address: "Jl. Contoh Alamat Toko No. 1",
      phone: "0812-3456-7890",
      bankName: "BCA",
      bankAccountNumber: "",
      bankAccountHolder: "",
      digitalPaymentName: "DANA",
      digitalPaymentNumber: "",
      digitalPaymentHolder: "",
      receiptFooter: "Terima kasih atas kunjungan Anda.",
      paperSize: "80mm",
    },
  });

  // 2. Seed default admin user (idempotent)
  const hashedPassword = await bcrypt.hash("admin123", 10);
  await prisma.user.upsert({
    where: { email: "admin@notaku.local" },
    update: {},
    create: {
      name: "Admin NotaKu",
      email: "admin@notaku.local",
      password: hashedPassword,
    },
  });

  console.log("Database seed selesai.");
}

main()
  .catch((error) => {
    console.error("Gagal menjalankan seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

