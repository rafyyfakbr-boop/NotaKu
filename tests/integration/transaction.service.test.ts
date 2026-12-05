import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  cancelTransaction,
  createTransaction,
  deleteTransaction,
  getTransactionById,
  listTransactions,
  TransactionServiceError,
  updateTransaction,
} from "@/services/transaction.service";
import { getIncomeReport } from "@/services/report.service";

const createdTransactionIds: string[] = [];

// Gunakan tanggal terisolasi jauh di masa depan agar tidak bercampur dengan transaksi produksi lokal
const TEST_DATE = "2099-07-15";

afterAll(async () => {
  if (createdTransactionIds.length > 0) {
    await prisma.transaction.deleteMany({
      where: {
        id: {
          in: createdTransactionIds,
        },
      },
    });
  }
  await prisma.$disconnect();
});

describe("Transaction & Report Service Integration", () => {
  it("menyimpan transaksi multi-item secara atomic dan menghitung total di server", async () => {
    const created = await createTransaction({
      transactionDate: TEST_DATE,
      customerName: "Pelanggan Uji Integrasi",
      customerAddress: "Jl. Pengujian No. 1",
      notes: "Catatan uji",
      discount: 10000,
      tax: 5000,
      paymentMethod: "TRANSFER",
      items: [
        {
          itemName: "Kandang Perkutut Besi Rajut",
          quantity: 2,
          unit: "Pcs",
          unitPrice: 125000,
        },
        {
          itemName: "Pakan Burung Curah",
          quantity: 1.5,
          unit: "Kg",
          unitPrice: 70000,
        },
      ],
    });

    createdTransactionIds.push(created.id);

    expect(created.invoiceNumber).toMatch(/^NK-20990715-\d{4}$/);
    expect(created.totalQuantity).toBe(3.5);
    expect(created.subtotal).toBe(355000);
    expect(created.discount).toBe(10000);
    expect(created.tax).toBe(5000);
    expect(created.total).toBe(350000);
    expect(created.items).toHaveLength(2);
    expect(created.status).toBe("COMPLETED");

    const fetched = await getTransactionById(created.id);
    expect(fetched).not.toBeNull();
    expect(fetched?.invoiceNumber).toBe(created.invoiceNumber);
  });

  it("menolak nomor nota duplikat", async () => {
    const duplicateInvoice = `TEST-DUP-${Date.now()}`;

    const first = await createTransaction({
      invoiceNumber: duplicateInvoice,
      transactionDate: TEST_DATE,
      customerName: "Uji Duplikat",
      customerAddress: "",
      notes: "",
      discount: 0,
      tax: 0,
      paymentMethod: "CASH",
      items: [
        {
          itemName: "Mika Kotak Ring",
          quantity: 1,
          unit: "Pak",
          unitPrice: 50000,
        },
      ],
    });
    createdTransactionIds.push(first.id);

    await expect(
      createTransaction({
        invoiceNumber: duplicateInvoice,
        transactionDate: TEST_DATE,
        customerName: "Uji Duplikat 2",
        customerAddress: "",
        notes: "",
        discount: 0,
        tax: 0,
        paymentMethod: "CASH",
        items: [
          {
            itemName: "Mika Kotak Ring",
            quantity: 1,
            unit: "Pak",
            unitPrice: 50000,
          },
        ],
      })
    ).rejects.toThrow(TransactionServiceError);
  });

  it("mencari, mengedit tanpa menghapus riwayat, membatalkan, dan mengecualikan transaksi batal dari laporan", async () => {
    const activeTx = await createTransaction({
      transactionDate: TEST_DATE,
      customerName: "Siti Uji Aktif",
      customerAddress: "Purwakarta",
      notes: "",
      discount: 0,
      tax: 0,
      paymentMethod: "QRIS",
      items: [
        {
          itemName: "Batok Kelapa",
          quantity: 10,
          unit: "Pcs",
          unitPrice: 2000,
        },
      ],
    });
    createdTransactionIds.push(activeTx.id);

    const toCancelTx = await createTransaction({
      transactionDate: TEST_DATE,
      customerName: "Budi Uji Batal",
      customerAddress: "",
      notes: "",
      discount: 0,
      tax: 0,
      paymentMethod: "CASH",
      items: [
        {
          itemName: "Untulan Besi",
          quantity: 5,
          unit: "Pcs",
          unitPrice: 20000,
        },
      ],
    });
    createdTransactionIds.push(toCancelTx.id);

    // 1. Search by customer name
    const searchResult = await listTransactions({
      search: "Siti Uji Aktif",
      dateFrom: TEST_DATE,
      dateTo: TEST_DATE,
      paymentMethod: "QRIS",
    });
    expect(searchResult.items.some((item) => item.id === activeTx.id)).toBe(true);

    // 2. Edit activeTx — nomor nota & ID tetap sama, total terupdate
    const edited = await updateTransaction(activeTx.id, {
      transactionDate: TEST_DATE,
      customerName: "Siti Uji Aktif (Edited)",
      customerAddress: "Purwakarta",
      notes: "Revisi qty",
      discount: 0,
      tax: 0,
      paymentMethod: "QRIS",
      items: [
        {
          itemName: "Batok Kelapa",
          quantity: 25,
          unit: "Pcs",
          unitPrice: 2000,
        },
      ],
    });
    expect(edited.id).toBe(activeTx.id);
    expect(edited.invoiceNumber).toBe(activeTx.invoiceNumber);
    expect(edited.total).toBe(50000);
    expect(edited.totalQuantity).toBe(25);

    // 3. Batalkan toCancelTx
    const cancelled = await cancelTransaction(toCancelTx.id);
    expect(cancelled.status).toBe("CANCELLED");

    // Edit transaksi yang sudah batal harus ditolak
    await expect(
      updateTransaction(toCancelTx.id, {
        transactionDate: TEST_DATE,
        customerName: "Tidak Boleh",
        customerAddress: "",
        notes: "",
        discount: 0,
        tax: 0,
        paymentMethod: "CASH",
        items: [
          {
            itemName: "Untulan Besi",
            quantity: 1,
            unit: "Pcs",
            unitPrice: 10000,
          },
        ],
      })
    ).rejects.toThrow(TransactionServiceError);

    // 4. Laporan pada TEST_DATE harus mengecualikan transaksi CANCELLED (100.000)
    // Transaksi COMPLETED pada TEST_DATE: 350.000 (test 1) + 50.000 (test 2) + 50.000 (edited activeTx) = 450.000
    const report = await getIncomeReport(
      { dateFrom: TEST_DATE, dateTo: TEST_DATE },
      new Date(2099, 6, 15)
    );

    expect(report.periodRevenue).toBe(450000);
    expect(report.periodTransactionCount).toBe(3);
    expect(report.periodCancelledCount).toBe(1);

    // 5. Hapus permanen transaksi batal (beserta itemnya via cascade)
    const deleted = await deleteTransaction(toCancelTx.id);
    expect(deleted.id).toBe(toCancelTx.id);
    const afterDelete = await getTransactionById(toCancelTx.id);
    expect(afterDelete).toBeNull();
  });
});

