import { describe, expect, it } from "vitest";
import {
  buildReceiptEscPosPayload,
  buildTestPrintEscPosPayload,
  formatLeftRightLines,
  formatReceiptPreviewLines,
  getColumnsForPaperWidth,
  wrapThermalText,
} from "@/services/printer/printer.formatter";
import { GS } from "@/services/printer/printer.escpos";
import type { StoreSettingsDTO, TransactionDTO } from "@/types";

const sampleStore: StoreSettingsDTO = {
  id: "store-1",
  storeName: "Gendis Petshop",
  address: "Purwakarta",
  phone: "0895-4122-33494",
  logo: null,
  bankName: "BCA",
  bankAccountNumber: "3740466762",
  bankAccountHolder: "Sulastri",
  digitalPaymentName: "Dana",
  digitalPaymentNumber: "0895-4122-33494",
  digitalPaymentHolder: "Sulastri",
  receiptFooter: "Terima kasih atas kepercayaan Anda",
  paperSize: "80mm",
};

const sampleTransaction: TransactionDTO = {
  id: "tx-1",
  invoiceNumber: "NK-20261130-0001",
  customerName: "Paski",
  customerAddress: "Cihuni Purwakarta",
  transactionDate: "2026-11-30T10:00:00.000Z",
  subtotal: 1680000,
  discount: 0,
  tax: 0,
  total: 1680000,
  totalQuantity: 13,
  paymentMethod: "CASH",
  notes: "Kirim sore hari",
  status: "COMPLETED",
  items: [
    {
      id: "item-1",
      itemName: "Kandang Perkutut Besi Rajut Premium Ukuran Besar Sekali",
      quantity: 2,
      unit: "Pcs",
      unitPrice: 125000,
      subtotal: 250000,
    },
    {
      id: "item-2",
      itemName: "Kandang Kutut Fiber Mahkota",
      quantity: 11,
      unit: "Pcs",
      unitPrice: 130000,
      subtotal: 1430000,
    },
  ],
  createdAt: "2026-11-30T10:00:00.000Z",
  updatedAt: "2026-11-30T10:00:00.000Z",
};

describe("Thermal Receipt Formatter (58mm & 80mm)", () => {
  it("mengembalikan lebar kolom standar 32 untuk 58mm dan 48 untuk 80mm", () => {
    expect(getColumnsForPaperWidth("58mm")).toBe(32);
    expect(getColumnsForPaperWidth("80mm")).toBe(48);
  });

  it("me-wrap nama barang panjang tanpa memotong teks di 58mm", () => {
    const wrapped = wrapThermalText(
      "Kandang Perkutut Besi Rajut Premium Ukuran Besar Sekali",
      32
    );
    expect(wrapped.length).toBeGreaterThan(1);
    for (const line of wrapped) {
      expect(line.length).toBeLessThanOrEqual(32);
    }
    expect(wrapped.join(" ")).toBe(
      "Kandang Perkutut Besi Rajut Premium Ukuran Besar Sekali"
    );
  });

  it("menjaga setiap baris preview struk 58mm dan 80mm tidak melebihi batas lebar kertas", () => {
    const lines58 = formatReceiptPreviewLines(sampleTransaction, sampleStore, "58mm");
    for (const line of lines58) {
      expect(line.length).toBeLessThanOrEqual(32);
    }

    const lines80 = formatReceiptPreviewLines(sampleTransaction, sampleStore, "80mm");
    for (const line of lines80) {
      expect(line.length).toBeLessThanOrEqual(48);
    }

    const joined80 = lines80.join("\n");
    expect(joined80).toContain("Gendis Petshop");
    expect(joined80).toContain("BCA : 3740466762");
    expect(joined80).toContain("Dana : 0895-4122-33494");
    expect(joined80).toContain("Paski");
    expect(joined80).toContain("Tot Qty 13");
    expect(joined80).toContain("1.680.000");
    expect(joined80).toContain("Terima kasih atas kepercayaan Anda");
  });

  it("menangani baris kiri+kanan yang terlalu panjang di 58mm tanpa overlap", () => {
    const lines = formatLeftRightLines(" 12500 Pcs @ 1.500.000", "18.750.000.000", 32);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) {
      expect(line.length).toBeLessThanOrEqual(32);
    }
  });

  it("membangun payload ESC/POS dengan dan tanpa auto-cut", () => {
    const withoutCut = buildReceiptEscPosPayload(sampleTransaction, sampleStore, {
      paperWidth: "80mm",
      autoCut: false,
    });
    const withCut = buildReceiptEscPosPayload(sampleTransaction, sampleStore, {
      paperWidth: "80mm",
      autoCut: true,
    });

    expect(withoutCut.length).toBeGreaterThan(100);
    expect(withCut.length).toBe(withoutCut.length + 4);
    expect(Array.from(withCut.slice(-4))).toEqual([GS, 0x56, 0x42, 0x00]);
  });

  it("membangun payload test print untuk 58mm dan 80mm", () => {
    const payload58 = buildTestPrintEscPosPayload("Gendis Petshop", {
      paperWidth: "58mm",
      density: "dark",
      autoCut: false,
    });
    expect(payload58.length).toBeGreaterThan(50);

    const decoded = new TextDecoder().decode(payload58);
    expect(decoded).toContain("TEST PRINT NOTAKU");
    expect(decoded).toContain("58mm (32 col)");
  });
});

