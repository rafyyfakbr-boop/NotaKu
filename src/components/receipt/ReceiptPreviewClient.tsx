"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, FilePlus2, History, Loader2, Printer, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThermalReceipt } from "@/components/receipt/ThermalReceipt";
import { PrintLoadingOverlay } from "@/components/receipt/PrintLoadingOverlay";
import { BluetoothPrintButton } from "@/components/printer/BluetoothPrintButton";
import { useReceiptPrint } from "@/hooks/use-receipt-print";
import { cn } from "@/lib/utils";
import {
  PAPER_SIZES,
  TRANSACTION_STATUS_LABELS,
  type PaperSize,
  type StoreSettingsDTO,
  type TransactionDTO,
} from "@/types";

interface ReceiptPreviewClientProps {
  transaction: TransactionDTO;
  storeSettings: StoreSettingsDTO;
}

const PAPER_SIZE_LABELS: Record<PaperSize, string> = {
  "58mm": "58 mm (Thermal Kecil)",
  "80mm": "80 mm (Thermal Standar)",
  A4: "A4 (Kertas Standar)",
};

export function ReceiptPreviewClient({
  transaction,
  storeSettings,
}: ReceiptPreviewClientProps) {
  const [paperSize, setPaperSize] = React.useState<PaperSize>(
    storeSettings.paperSize || "80mm"
  );

  const { contentRef, handlePrint, isPrinting } = useReceiptPrint({
    paperSize,
    documentTitle: `Nota-${transaction.invoiceNumber}`,
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Toolbar Kontrol — Disembunyikan saat Print */}
      <div className="no-print sticky top-0 z-20 border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Button asChild variant="outline" size="sm">
              <Link href="/transactions">
                <ArrowLeft className="h-4 w-4" />
                Kembali
              </Link>
            </Button>

            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-semibold text-dark">
                {transaction.invoiceNumber}
              </span>
              <Badge
                variant={
                  transaction.status === "CANCELLED" ? "destructive" : "default"
                }
              >
                {TRANSACTION_STATUS_LABELS[transaction.status]}
              </Badge>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Pemilih Ukuran Kertas */}
            <div
              role="group"
              aria-label="Pilih ukuran kertas cetak"
              className="inline-flex rounded-md border border-border bg-background p-0.5"
            >
              {PAPER_SIZES.map((size) => {
                const active = paperSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setPaperSize(size)}
                    aria-pressed={active}
                    className={cn(
                      "rounded px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground hover:bg-secondary"
                    )}
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            <BluetoothPrintButton
              transaction={transaction}
              storeSettings={storeSettings}
              selectedPaperSize={paperSize}
              onFallbackBrowserPrint={() => handlePrint()}
              size="sm"
            />

            <Button
              onClick={() => handlePrint()}
              variant="outline"
              size="sm"
              disabled={isPrinting}
            >
              {isPrinting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Printer className="h-4 w-4" />
              )}
              {isPrinting ? "Menyiapkan..." : "Browser Print"}
            </Button>
          </div>
        </div>
      </div>

      {/* Area Preview Kertas Struk */}
      <div className="receipt-print-canvas mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {/* Info ukuran & tips cetak browser */}
        <div className="no-print mx-auto mb-5 flex max-w-xl items-start gap-2.5 rounded-lg border border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div className="space-y-0.5">
            <p className="font-medium text-foreground">
              Ukuran aktif: {PAPER_SIZE_LABELS[paperSize]}
            </p>
            <p>
              Pencetakan menggunakan dialog print browser. Pilih printer thermal Anda,
              atur <strong>Margins: None</strong>, dan nonaktifkan{" "}
              <strong>Headers &amp; Footers</strong> agar hasil cetak rapi.
            </p>
          </div>
        </div>

        {/* Kanvas Preview Menyerupai Kertas Asli */}
        <div className="receipt-print-canvas flex justify-center overflow-x-auto py-2">
          <div className="receipt-print-canvas rounded-sm border border-border bg-white shadow-sm">
            <ThermalReceipt
              ref={contentRef}
              transaction={transaction}
              storeSettings={storeSettings}
              paperSize={paperSize}
            />
          </div>
        </div>

        {/* Aksi cepat di bawah preview */}
        <div className="no-print mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button asChild variant="outline">
            <Link href="/create-transaction">
              <FilePlus2 className="h-4 w-4" />
              Buat Nota Baru
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/transactions">
              <History className="h-4 w-4" />
              Riwayat Transaksi
            </Link>
          </Button>
          <BluetoothPrintButton
            transaction={transaction}
            storeSettings={storeSettings}
            selectedPaperSize={paperSize}
            onFallbackBrowserPrint={() => handlePrint()}
            size="default"
            showLoadingOverlay={false}
          />
          <Button
            onClick={() => handlePrint()}
            variant="outline"
            disabled={isPrinting}
          >
            {isPrinting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Printer className="h-4 w-4" />
            )}
            {isPrinting ? "Menyiapkan Cetak..." : `Browser Print (${paperSize})`}
          </Button>
        </div>
      </div>

      <PrintLoadingOverlay
        visible={isPrinting}
        mode="browser"
        title="Menyiapkan Nota untuk Dicetak"
        description={`Memuat pratinjau ${transaction.invoiceNumber} (${paperSize}) sebelum membuka dialog cetak.`}
      />
    </div>
  );
}

