"use client";

import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { Eye, Loader2, Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { formatQuantity, formatRupiah, parseNumericInput } from "@/lib/money";
import {
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
} from "@/types";
import type { TransactionFormInput } from "@/schemas/transaction.schema";

interface TransactionSummaryCardProps {
  itemCount: number;
  totalQuantity: number;
  subtotal: number;
  total: number;
  selectedPaymentMethod: PaymentMethod;
  onSelectPaymentMethod: (method: PaymentMethod) => void;
  register: UseFormRegister<TransactionFormInput>;
  errors: FieldErrors<TransactionFormInput>;
  isSubmitting: boolean;
  submitLabel?: string;
  onPreviewReceipt?: () => void;
}

export function TransactionSummaryCard({
  itemCount,
  totalQuantity,
  subtotal,
  total,
  selectedPaymentMethod,
  onSelectPaymentMethod,
  register,
  errors,
  isSubmitting,
  submitLabel = "Simpan Transaksi",
  onPreviewReceipt,
}: TransactionSummaryCardProps) {
  return (
    <Card className="lg:sticky lg:top-6">
      <CardHeader className="pb-3">
        <CardTitle>Ringkasan Pembayaran</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Statistik Qty & Subtotal */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Jumlah Jenis Barang</span>
            <span className="font-medium text-foreground tabular-nums">{itemCount} item</span>
          </div>
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Total Quantity</span>
            <span className="font-medium text-foreground tabular-nums">
              {formatQuantity(totalQuantity)}
            </span>
          </div>
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span className="font-semibold text-dark tabular-nums">
              {formatRupiah(subtotal)}
            </span>
          </div>
        </div>

        <Separator />

        {/* Diskon & Pajak */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="discount">Diskon (Rp)</Label>
            <Input
              id="discount"
              type="number"
              inputMode="numeric"
              min="0"
              step="any"
              placeholder="0"
              aria-invalid={Boolean(errors.discount)}
              {...register("discount", {
                setValueAs: parseNumericInput,
              })}
            />
            {errors.discount && (
              <p className="text-xs text-destructive">{errors.discount.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tax">Pajak (Rp)</Label>
            <Input
              id="tax"
              type="number"
              inputMode="numeric"
              min="0"
              step="any"
              placeholder="0"
              aria-invalid={Boolean(errors.tax)}
              {...register("tax", {
                setValueAs: parseNumericInput,
              })}
            />
            {errors.tax && (
              <p className="text-xs text-destructive">{errors.tax.message}</p>
            )}
          </div>
        </div>

        {/* Grand Total */}
        <div className="rounded-lg border border-primary/20 bg-accent px-4 py-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-accent-foreground">
              Total Pembayaran
            </span>
            <span className="text-xl font-bold tracking-tight text-dark tabular-nums">
              {formatRupiah(total)}
            </span>
          </div>
        </div>

        {/* Metode Pembayaran */}
        <div className="space-y-2">
          <Label>Metode Pembayaran</Label>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENT_METHODS.map((method) => {
              const active = selectedPaymentMethod === method;
              return (
                <button
                  key={method}
                  type="button"
                  onClick={() => onSelectPaymentMethod(method)}
                  aria-pressed={active}
                  className={cn(
                    "h-10 rounded-md border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-foreground hover:bg-secondary"
                  )}
                >
                  {PAYMENT_METHOD_LABELS[method]}
                </button>
              );
            })}
          </div>
          {errors.paymentMethod && (
            <p className="text-xs text-destructive">{errors.paymentMethod.message}</p>
          )}
        </div>

        {/* Catatan */}
        <div className="space-y-1.5">
          <Label htmlFor="notes">Catatan (Opsional)</Label>
          <Textarea
            id="notes"
            rows={2}
            placeholder="Contoh: Barang dikirim besok pagi / DP lunas"
            {...register("notes")}
          />
          {errors.notes && (
            <p className="text-xs text-destructive">{errors.notes.message}</p>
          )}
        </div>

        {/* Tombol Simpan & Preview */}
        <div className="space-y-2 pt-1">
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                {submitLabel}
              </>
            )}
          </Button>

          {onPreviewReceipt && (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={onPreviewReceipt}
            >
              <Eye className="h-4 w-4" />
              Preview Struk
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

