"use client";

import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { calculateItemSubtotal, formatRupiah } from "@/lib/money";
import type { TransactionFormInput } from "@/schemas/transaction.schema";

interface TransactionItemRowProps {
  index: number;
  register: UseFormRegister<TransactionFormInput>;
  errors: FieldErrors<TransactionFormInput>;
  quantityValue: number;
  unitPriceValue: number;
  canRemove: boolean;
  onRemove: () => void;
}

function parseNumericInput(value: string): number {
  if (value === "" || value === null || value === undefined) {
    return 0;
  }
  const normalized = value.replace(",", ".");
  const parsed = Number(normalized);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function TransactionItemRow({
  index,
  register,
  errors,
  quantityValue,
  unitPriceValue,
  canRemove,
  onRemove,
}: TransactionItemRowProps) {
  const itemErrors = errors.items?.[index];
  const safeQty = Number.isFinite(quantityValue) ? quantityValue : 0;
  const safePrice = Number.isFinite(unitPriceValue) ? unitPriceValue : 0;
  const itemSubtotal = calculateItemSubtotal(safeQty, safePrice);

  return (
    <div className="rounded-lg border border-border bg-surface p-3.5 transition-colors hover:border-slate-300">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-start">
        {/* Nomor & Nama Barang */}
        <div className="md:col-span-5">
          <label
            htmlFor={`items.${index}.itemName`}
            className="mb-1 block text-xs font-medium text-muted-foreground md:hidden"
          >
            Nama Barang / Jasa ({index + 1})
          </label>
          <div className="flex items-center gap-2">
            <span className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-md bg-secondary text-xs font-semibold text-muted-foreground md:inline-flex">
              {index + 1}
            </span>
            <Input
              id={`items.${index}.itemName`}
              placeholder="Contoh: Kandang Perkutut Besi Rajut"
              aria-invalid={Boolean(itemErrors?.itemName)}
              {...register(`items.${index}.itemName`)}
            />
          </div>
          {itemErrors?.itemName && (
            <p className="mt-1 text-xs text-destructive md:pl-9">
              {itemErrors.itemName.message}
            </p>
          )}
        </div>

        {/* Quantity */}
        <div className="grid grid-cols-2 gap-3 md:col-span-3">
          <div>
            <label
              htmlFor={`items.${index}.quantity`}
              className="mb-1 block text-xs font-medium text-muted-foreground md:hidden"
            >
              Qty
            </label>
            <Input
              id={`items.${index}.quantity`}
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              placeholder="1"
              aria-invalid={Boolean(itemErrors?.quantity)}
              {...register(`items.${index}.quantity`, {
                setValueAs: parseNumericInput,
              })}
            />
            {itemErrors?.quantity && (
              <p className="mt-1 text-xs text-destructive">
                {itemErrors.quantity.message}
              </p>
            )}
          </div>

          {/* Satuan */}
          <div>
            <label
              htmlFor={`items.${index}.unit`}
              className="mb-1 block text-xs font-medium text-muted-foreground md:hidden"
            >
              Satuan
            </label>
            <Input
              id={`items.${index}.unit`}
              list="notaku-unit-options"
              placeholder="Pcs"
              aria-invalid={Boolean(itemErrors?.unit)}
              {...register(`items.${index}.unit`)}
            />
            {itemErrors?.unit && (
              <p className="mt-1 text-xs text-destructive">{itemErrors.unit.message}</p>
            )}
          </div>
        </div>

        {/* Harga Satuan */}
        <div className="md:col-span-2">
          <label
            htmlFor={`items.${index}.unitPrice`}
            className="mb-1 block text-xs font-medium text-muted-foreground md:hidden"
          >
            Harga Satuan (Rp)
          </label>
          <Input
            id={`items.${index}.unitPrice`}
            type="number"
            inputMode="numeric"
            step="any"
            min="0"
            placeholder="0"
            aria-invalid={Boolean(itemErrors?.unitPrice)}
            {...register(`items.${index}.unitPrice`, {
              setValueAs: parseNumericInput,
            })}
          />
          {itemErrors?.unitPrice && (
            <p className="mt-1 text-xs text-destructive">
              {itemErrors.unitPrice.message}
            </p>
          )}
        </div>

        {/* Subtotal & Hapus */}
        <div className="flex items-center justify-between border-t border-border pt-2.5 md:col-span-2 md:justify-end md:gap-2 md:border-t-0 md:pt-0">
          <div className="text-left md:text-right">
            <span className="block text-[11px] font-medium text-muted-foreground md:hidden">
              Subtotal
            </span>
            <span className="inline-block py-2 text-sm font-semibold tabular-nums text-dark">
              {formatRupiah(itemSubtotal)}
            </span>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onRemove}
            disabled={!canRemove}
            aria-label={`Hapus barang baris ${index + 1}`}
            title={canRemove ? "Hapus item" : "Minimal harus ada 1 item"}
            className="text-muted-foreground hover:bg-red-50 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

