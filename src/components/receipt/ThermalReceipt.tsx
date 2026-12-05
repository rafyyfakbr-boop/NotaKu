import * as React from "react";
import { format } from "date-fns";
import { formatQuantity, formatReceiptAmount } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
  PAYMENT_METHOD_LABELS,
  type PaperSize,
  type StoreSettingsDTO,
  type TransactionDTO,
} from "@/types";

interface ThermalReceiptProps {
  transaction: TransactionDTO;
  storeSettings: StoreSettingsDTO;
  paperSize?: PaperSize;
  className?: string;
}

function formatReceiptDateOnly(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return format(parsed, "dd/MM/yyyy");
}

export const ThermalReceipt = React.forwardRef<HTMLDivElement, ThermalReceiptProps>(
  function ThermalReceipt(
    { transaction, storeSettings, paperSize = "80mm", className },
    ref
  ) {
    const sizeClass =
      paperSize === "58mm"
        ? "thermal-receipt-58mm"
        : paperSize === "A4"
          ? "thermal-receipt-a4"
          : "thermal-receipt-80mm";

    const isCompact = paperSize === "58mm";
    const isA4 = paperSize === "A4";

    const hasBankInfo = Boolean(storeSettings.bankAccountNumber?.trim());
    const hasDigitalPaymentInfo = Boolean(storeSettings.digitalPaymentNumber?.trim());
    const hasCustomerInfo = Boolean(
      transaction.customerName?.trim() || transaction.customerAddress?.trim()
    );
    const hasDiscount = transaction.discount > 0;
    const hasTax = transaction.tax > 0;
    const isCancelled = transaction.status === "CANCELLED";

    return (
      <div
        ref={ref}
        className={cn("thermal-receipt", sizeClass, className)}
        data-paper-size={paperSize}
      >
        {/* HEADER TOKO */}
        <header className="text-center">
          {storeSettings.logo?.trim() && (
            <div className="mb-1.5 flex justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={storeSettings.logo}
                alt={`Logo ${storeSettings.storeName}`}
                className={cn(
                  "object-contain grayscale contrast-125",
                  isCompact ? "max-h-10" : isA4 ? "max-h-16" : "max-h-12"
                )}
              />
            </div>
          )}

          <div
            className={cn(
              "font-bold tracking-tight text-black",
              isCompact ? "text-[13px]" : isA4 ? "text-[20px]" : "text-[15px]"
            )}
          >
            {storeSettings.storeName}
          </div>

          {storeSettings.address?.trim() && (
            <div className="mt-0.5 text-black whitespace-pre-line">
              {storeSettings.address}
            </div>
          )}

          {storeSettings.phone?.trim() && (
            <div className="text-black">Telp: {storeSettings.phone}</div>
          )}

          {/* Informasi Rekening Bank (Opsional) */}
          {hasBankInfo && (
            <div className={cn(isCompact ? "mt-1.5" : "mt-2")}>
              <div>
                {(storeSettings.bankName?.trim() || "BCA")} :{" "}
                {storeSettings.bankAccountNumber}
              </div>
              {storeSettings.bankAccountHolder?.trim() && (
                <div>A/N {storeSettings.bankAccountHolder}</div>
              )}
            </div>
          )}

          {/* Informasi Pembayaran Digital / DANA (Opsional) */}
          {hasDigitalPaymentInfo && (
            <div className={cn(isCompact ? "mt-1.5" : "mt-2")}>
              <div>
                {(storeSettings.digitalPaymentName?.trim() || "Dana")} :{" "}
                {storeSettings.digitalPaymentNumber}
              </div>
              {storeSettings.digitalPaymentHolder?.trim() && (
                <div>A/N {storeSettings.digitalPaymentHolder}</div>
              )}
            </div>
          )}
        </header>

        {/* STATUS DIBATALKAN */}
        {isCancelled && (
          <div className="my-2 border border-dashed border-black py-1 text-center font-bold uppercase">
            *** TRANSAKSI DIBATALKAN ***
          </div>
        )}

        {/* TANGGAL & NOMOR NOTA */}
        <section className={cn(isCompact ? "mt-2.5" : "mt-3.5")}>
          <div className="flex items-baseline justify-between gap-2">
            <span>{formatReceiptDateOnly(transaction.transactionDate)}</span>
            <span className="text-right">{transaction.invoiceNumber}</span>
          </div>
        </section>

        <hr className="thermal-divider" />

        {/* INFORMASI PELANGGAN (OPSIONAL) */}
        {hasCustomerInfo && (
          <>
            <section className="text-left">
              {transaction.customerName?.trim() && (
                <div className="font-semibold">{transaction.customerName}</div>
              )}
              {transaction.customerAddress?.trim() && (
                <div className="whitespace-pre-line">{transaction.customerAddress}</div>
              )}
            </section>
            <hr className="thermal-divider" />
          </>
        )}

        {/* DAFTAR BARANG — FORMAT 2 BARIS TRADISIONAL */}
        <section
          aria-label="Daftar item transaksi"
          className={cn(isCompact ? "space-y-1" : isA4 ? "space-y-2" : "space-y-1.5")}
        >
          {transaction.items.map((item) => (
            <div key={item.id} className="thermal-receipt-item">
              {/* Baris 1: Nama barang rata kiri, otomatis wrap jika panjang */}
              <div className="text-left font-medium leading-snug">{item.itemName}</div>

              {/* Baris 2: Qty Satuan @ Harga (kiri, indent tipis) & Subtotal (rata kanan) */}
              <div className="flex items-baseline justify-between gap-2 pl-2">
                <span className="min-w-0">
                  {formatQuantity(item.quantity)} {item.unit} @{" "}
                  {formatReceiptAmount(item.unitPrice)}
                </span>
                <span className="shrink-0 whitespace-nowrap text-right tabular-nums">
                  {formatReceiptAmount(item.subtotal)}
                </span>
              </div>
            </div>
          ))}
        </section>

        <hr className="thermal-divider" />

        {/* RINGKASAN STRUK */}
        <section className="thermal-receipt-summary space-y-1">
          <div>Tot Qty {formatQuantity(transaction.totalQuantity)}</div>

          {(hasDiscount || hasTax) && (
            <div className="space-y-0.5 pt-0.5">
              <div className="flex items-baseline justify-between gap-2">
                <span>Subtotal</span>
                <span className="shrink-0 whitespace-nowrap tabular-nums">
                  {formatReceiptAmount(transaction.subtotal)}
                </span>
              </div>

              {hasDiscount && (
                <div className="flex items-baseline justify-between gap-2">
                  <span>Diskon</span>
                  <span className="shrink-0 whitespace-nowrap tabular-nums">
                    -{formatReceiptAmount(transaction.discount)}
                  </span>
                </div>
              )}

              {hasTax && (
                <div className="flex items-baseline justify-between gap-2">
                  <span>Pajak</span>
                  <span className="shrink-0 whitespace-nowrap tabular-nums">
                    {formatReceiptAmount(transaction.tax)}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* TOTAL PEMBAYARAN */}
          <div
            className={cn(
              "flex items-baseline justify-between gap-2 pt-1 font-bold text-black",
              isCompact ? "text-[14px]" : isA4 ? "text-[20px]" : "text-[17px]"
            )}
          >
            <span>TOTAL</span>
            <span className="shrink-0 whitespace-nowrap tabular-nums">
              {formatReceiptAmount(transaction.total)}
            </span>
          </div>

          {/* METODE PEMBAYARAN */}
          <div className="flex items-baseline justify-between gap-2 pt-0.5">
            <span>BAYAR</span>
            <span className="shrink-0 whitespace-nowrap">
              {PAYMENT_METHOD_LABELS[transaction.paymentMethod]}
            </span>
          </div>

          {/* CATATAN TAMBAHAN */}
          {transaction.notes?.trim() && (
            <div className="pt-1 text-left">
              <span>Catatan: </span>
              <span className="whitespace-pre-line">{transaction.notes}</span>
            </div>
          )}
        </section>

        {/* FOOTER UCAPAN TERIMA KASIH */}
        {storeSettings.receiptFooter?.trim() && (
          <>
            <hr className="thermal-divider" />
            <footer className="pt-0.5 text-center whitespace-pre-line">
              {storeSettings.receiptFooter}
            </footer>
          </>
        )}
      </div>
    );
  }
);

