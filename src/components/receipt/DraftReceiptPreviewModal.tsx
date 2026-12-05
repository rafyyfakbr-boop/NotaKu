"use client";

import * as React from "react";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ThermalReceipt } from "@/components/receipt/ThermalReceipt";
import { cn } from "@/lib/utils";
import { PAPER_SIZES, type PaperSize, type StoreSettingsDTO, type TransactionDTO } from "@/types";

interface DraftReceiptPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draftTransaction: TransactionDTO;
  storeSettings: StoreSettingsDTO;
}

export function DraftReceiptPreviewModal({
  open,
  onOpenChange,
  draftTransaction,
  storeSettings,
}: DraftReceiptPreviewModalProps) {
  const [paperSize, setPaperSize] = React.useState<PaperSize>(
    storeSettings.paperSize || "80mm"
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <div>
              <DialogTitle className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-primary" />
                Preview Struk (Draft)
              </DialogTitle>
              <DialogDescription className="mt-1">
                Pratinjau tampilan struk sebelum transaksi disimpan.
              </DialogDescription>
            </div>

            <div
              role="group"
              aria-label="Pilih ukuran kertas preview"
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
                      "rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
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
          </div>
        </DialogHeader>

        <div className="flex justify-center overflow-x-auto rounded-md border border-border bg-slate-100 p-4">
          <div className="rounded-sm border border-border bg-white shadow-xs">
            <ThermalReceipt
              transaction={draftTransaction}
              storeSettings={storeSettings}
              paperSize={paperSize}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Tutup Preview
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

