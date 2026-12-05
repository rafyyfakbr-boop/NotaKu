import { describe, expect, it } from "vitest";
import {
  calculateItemSubtotal,
  calculateTransactionTotals,
  formatQuantity,
  formatReceiptAmount,
  formatRupiah,
  parseNumericInput,
} from "@/lib/money";
import { buildReceiptPageStyle } from "@/lib/receipt-print";
import { transactionFormSchema } from "@/schemas/transaction.schema";

describe("Money & Transaction Calculation (Decimal precision)", () => {
  it("menghitung subtotal satu item dengan akurat", () => {
    const subtotal = calculateItemSubtotal(2, 125000);
    expect(subtotal.toNumber()).toBe(250000);
  });

  it("menghitung banyak item jutaan dan total quantity sesuai contoh struk referensi", () => {
    const result = calculateTransactionTotals([
      { quantity: 2, unitPrice: 125000 }, // 250.000
      { quantity: 11, unitPrice: 130000 }, // 1.430.000
      { quantity: 1, unitPrice: 90000 }, // 90.000
      { quantity: 3, unitPrice: 70000 }, // 210.000
      { quantity: 75, unitPrice: 1600 }, // 120.000
      { quantity: 20, unitPrice: 16000 }, // 320.000
      { quantity: 1, unitPrice: 75000 }, // 75.000
      { quantity: 1, unitPrice: 65000 }, // 65.000
      { quantity: 1, unitPrice: 62000 }, // 62.000
      { quantity: 2, unitPrice: 45000 }, // 90.000
      { quantity: 1, unitPrice: 50000 }, // 50.000
      { quantity: 2, unitPrice: 55000 }, // 110.000
      { quantity: 2, unitPrice: 50000 }, // 100.000
    ]);

    expect(result.totalQuantity.toNumber()).toBe(122);
    expect(result.subtotal.toNumber()).toBe(2972000);
    expect(result.total.toNumber()).toBe(2972000);
  });

  it("menghindari floating-point error pada quantity desimal", () => {
    const result = calculateTransactionTotals([
      { quantity: 0.1, unitPrice: 10000 },
      { quantity: 0.2, unitPrice: 10000 },
      { quantity: 1.5, unitPrice: 70000 },
    ]);

    expect(result.totalQuantity.toNumber()).toBe(1.8);
    expect(result.subtotal.toNumber()).toBe(108000);
  });

  it("menghitung diskon dan pajak dengan tepat", () => {
    const result = calculateTransactionTotals(
      [{ quantity: 4, unitPrice: 50000 }],
      15000,
      10000
    );

    expect(result.subtotal.toNumber()).toBe(200000);
    expect(result.discount.toNumber()).toBe(15000);
    expect(result.tax.toNumber()).toBe(10000);
    expect(result.total.toNumber()).toBe(195000);
  });

  it("memformat Rupiah, angka struk, dan quantity dengan benar", () => {
    expect(formatRupiah(1430000)).toBe("Rp1.430.000");
    expect(formatReceiptAmount(250000)).toBe("250.000");
    expect(formatQuantity(2)).toBe("2");
    expect(formatQuantity(1.5)).toBe("1,5");
  });

  it("mem-parse berbagai tipe input numerik tanpa error", () => {
    expect(parseNumericInput(1)).toBe(1);
    expect(parseNumericInput("2.5")).toBe(2.5);
    expect(parseNumericInput("2,5")).toBe(2.5);
    expect(parseNumericInput("")).toBe(0);
    expect(parseNumericInput(null)).toBe(0);
    expect(parseNumericInput(undefined)).toBe(0);
  });
});

describe("Transaction Form Zod Validation", () => {
  const validItem = {
    itemName: "Kandang Perkutut Besi Rajut",
    quantity: 2,
    unit: "Pcs",
    unitPrice: 125000,
  };

  const validPayload = {
    transactionDate: "2026-12-05",
    customerName: "Paski",
    customerAddress: "Cihuni Purwakarta",
    notes: "",
    discount: 0,
    tax: 0,
    paymentMethod: "CASH" as const,
    items: [validItem],
  };

  it("menerima transaksi valid", () => {
    const parsed = transactionFormSchema.safeParse(validPayload);
    expect(parsed.success).toBe(true);
  });

  it("menolak transaksi tanpa item (kosong)", () => {
    const parsed = transactionFormSchema.safeParse({
      ...validPayload,
      items: [],
    });
    expect(parsed.success).toBe(false);
  });

  it("menolak nilai negatif pada qty, harga satuan, diskon, atau pajak", () => {
    expect(
      transactionFormSchema.safeParse({
        ...validPayload,
        items: [{ ...validItem, quantity: -1 }],
      }).success
    ).toBe(false);

    expect(
      transactionFormSchema.safeParse({
        ...validPayload,
        items: [{ ...validItem, unitPrice: -5000 }],
      }).success
    ).toBe(false);

    expect(
      transactionFormSchema.safeParse({
        ...validPayload,
        discount: -1000,
      }).success
    ).toBe(false);

    expect(
      transactionFormSchema.safeParse({
        ...validPayload,
        tax: -500,
      }).success
    ).toBe(false);
  });

  it("menolak diskon yang melebihi subtotal", () => {
    const parsed = transactionFormSchema.safeParse({
      ...validPayload,
      discount: 300000,
    });
    expect(parsed.success).toBe(false);
  });
});

describe("Receipt Print CSS Configuration", () => {
  it("menghasilkan aturan @page sesuai ukuran kertas 58mm, 80mm, dan A4", () => {
    expect(buildReceiptPageStyle("58mm")).toContain("size: 58mm auto");
    expect(buildReceiptPageStyle("80mm")).toContain("size: 80mm auto");
    expect(buildReceiptPageStyle("A4")).toContain("size: A4 portrait");
  });
});
