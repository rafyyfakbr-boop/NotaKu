"use client";

import * as React from "react";
import Link from "next/link";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  CheckCircle2,
  Plus,
  Printer,
  RotateCcw,
  History,
} from "lucide-react";
import {
  transactionFormSchema,
  type TransactionFormInput,
} from "@/schemas/transaction.schema";
import {
  createTransactionAction,
  getNextInvoicePreviewAction,
  type ActionResult,
} from "@/actions/transaction.actions";
import { calculateTransactionTotals, formatQuantity, formatRupiah } from "@/lib/money";
import { formatDateInputValue } from "@/lib/date";
import {
  DEFAULT_UNITS,
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
  type StoreSettingsDTO,
  type TransactionDTO,
} from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TransactionItemRow } from "./TransactionItemRow";
import { TransactionSummaryCard } from "./TransactionSummaryCard";
import { DraftReceiptPreviewModal } from "@/components/receipt/DraftReceiptPreviewModal";

interface TransactionFormProps {
  initialInvoicePreview: string;
  storeSettings?: StoreSettingsDTO;
  mode?: "create" | "edit";
  initialValues?: TransactionFormInput;
  onSubmitOverride?: (
    data: TransactionFormInput
  ) => Promise<ActionResult<TransactionDTO>>;
  onSuccessRedirect?: (tx: TransactionDTO) => void;
}

function createEmptyItem() {
  return {
    itemName: "",
    quantity: 1,
    unit: "Pcs",
    unitPrice: 0,
  };
}

export function TransactionForm({
  initialInvoicePreview,
  storeSettings,
  mode = "create",
  initialValues,
  onSubmitOverride,
  onSuccessRedirect,
}: TransactionFormProps) {
  const [invoicePreview, setInvoicePreview] = React.useState(initialInvoicePreview);
  const [savedTransaction, setSavedTransaction] = React.useState<TransactionDTO | null>(
    null
  );
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const defaultFormValues: TransactionFormInput = initialValues ?? {
    transactionDate: formatDateInputValue(new Date()),
    customerName: "",
    customerAddress: "",
    notes: "",
    discount: 0,
    tax: 0,
    paymentMethod: "CASH",
    items: [createEmptyItem()],
  };

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<TransactionFormInput>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: defaultFormValues,
    mode: "onSubmit",
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const rawWatchedItems = useWatch({ control, name: "items" });
  const watchedItems = React.useMemo(
    () => rawWatchedItems ?? [],
    [rawWatchedItems]
  );
  const watchedDiscount = useWatch({ control, name: "discount" }) ?? 0;
  const watchedTax = useWatch({ control, name: "tax" }) ?? 0;
  const watchedPaymentMethod =
    (useWatch({ control, name: "paymentMethod" }) as PaymentMethod | undefined) ?? "CASH";
  const watchedDate = useWatch({ control, name: "transactionDate" });
  const watchedCustomerName = useWatch({ control, name: "customerName" }) ?? "";
  const watchedCustomerAddress = useWatch({ control, name: "customerAddress" }) ?? "";
  const watchedNotes = useWatch({ control, name: "notes" }) ?? "";

  // Perbarui preview nomor nota otomatis saat tanggal transaksi diganti (mode create)
  React.useEffect(() => {
    if (mode !== "create" || !watchedDate) return;

    let active = true;
    getNextInvoicePreviewAction(watchedDate)
      .then((nextNo) => {
        if (active) {
          setInvoicePreview(nextNo);
        }
      })
      .catch(() => {
        // Abaikan kegagalan preview; nomor final selalu dibuat di server saat simpan
      });

    return () => {
      active = false;
    };
  }, [watchedDate, mode]);

  const calculation = React.useMemo(() => {
    return calculateTransactionTotals(
      watchedItems.map((item) => ({
        quantity: Number.isFinite(item?.quantity) ? item.quantity : 0,
        unitPrice: Number.isFinite(item?.unitPrice) ? item.unitPrice : 0,
      })),
      Number.isFinite(watchedDiscount) ? watchedDiscount : 0,
      Number.isFinite(watchedTax) ? watchedTax : 0
    );
  }, [watchedItems, watchedDiscount, watchedTax]);

  const draftTransaction = React.useMemo<TransactionDTO>(() => {
    const nowIso = new Date().toISOString();
    return {
      id: "draft",
      invoiceNumber: invoicePreview,
      customerName: watchedCustomerName.trim() || null,
      customerAddress: watchedCustomerAddress.trim() || null,
      transactionDate: watchedDate || nowIso,
      subtotal: calculation.subtotal.toNumber(),
      discount: calculation.discount.toNumber(),
      tax: calculation.tax.toNumber(),
      total: calculation.total.toNumber(),
      totalQuantity: calculation.totalQuantity.toNumber(),
      paymentMethod: watchedPaymentMethod,
      notes: watchedNotes.trim() || null,
      status: "COMPLETED",
      items: watchedItems.map((item, idx) => {
        const calcItem = calculation.items[idx];
        return {
          id: `draft-item-${idx}`,
          itemName: item?.itemName?.trim() || "(Belum diisi)",
          quantity: calcItem ? calcItem.quantity.toNumber() : 0,
          unit: item?.unit?.trim() || "Pcs",
          unitPrice: calcItem ? calcItem.unitPrice.toNumber() : 0,
          subtotal: calcItem ? calcItem.subtotal.toNumber() : 0,
        };
      }),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  }, [
    invoicePreview,
    watchedCustomerName,
    watchedCustomerAddress,
    watchedDate,
    watchedPaymentMethod,
    watchedNotes,
    watchedItems,
    calculation,
  ]);

  const onSubmit = async (data: TransactionFormInput) => {
    setIsSubmitting(true);
    try {
      const result = onSubmitOverride
        ? await onSubmitOverride(data)
        : await createTransactionAction(data);

      if (!result.success || !result.data) {
        toast.error(result.error ?? "Gagal menyimpan transaksi");
        return;
      }

      toast.success(
        mode === "edit"
          ? `Transaksi ${result.data.invoiceNumber} berhasil diperbarui`
          : `Nota ${result.data.invoiceNumber} berhasil disimpan`
      );

      if (onSuccessRedirect) {
        onSuccessRedirect(result.data);
        return;
      }

      setSavedTransaction(result.data);
    } catch {
      toast.error("Terjadi kesalahan jaringan. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartNewTransaction = async () => {
    const today = formatDateInputValue(new Date());
    setSavedTransaction(null);
    reset({
      transactionDate: today,
      customerName: "",
      customerAddress: "",
      notes: "",
      discount: 0,
      tax: 0,
      paymentMethod: "CASH",
      items: [createEmptyItem()],
    });

    try {
      const nextNo = await getNextInvoicePreviewAction(today);
      setInvoicePreview(nextNo);
    } catch {
      // Abaikan jika gagal refresh preview
    }
  };

  return (
    <>
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
      >
        {/* Kolom Kiri: Info Transaksi + Daftar Item */}
        <div className="space-y-6 lg:col-span-8">
          {/* Informasi Transaksi */}
          <Card>
            <CardHeader className="pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Informasi Transaksi</CardTitle>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">No. Nota:</span>
                  <Badge variant="secondary" className="font-mono text-xs font-semibold">
                    {invoicePreview}
                  </Badge>
                  {mode === "create" && <Badge variant="default">Otomatis</Badge>}
                </div>
              </div>
            </CardHeader>

            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="transactionDate">Tanggal Transaksi</Label>
                <Input
                  id="transactionDate"
                  type="date"
                  aria-invalid={Boolean(errors.transactionDate)}
                  {...register("transactionDate")}
                />
                {errors.transactionDate && (
                  <p className="text-xs text-destructive">
                    {errors.transactionDate.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="customerName">Nama Pelanggan (Opsional)</Label>
                <Input
                  id="customerName"
                  placeholder="Contoh: Bpk. Ahmad / Umum"
                  aria-invalid={Boolean(errors.customerName)}
                  {...register("customerName")}
                />
                {errors.customerName && (
                  <p className="text-xs text-destructive">
                    {errors.customerName.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="customerAddress">Alamat Pelanggan (Opsional)</Label>
                <Input
                  id="customerAddress"
                  placeholder="Contoh: Jl. Merdeka No. 12, Surabaya"
                  aria-invalid={Boolean(errors.customerAddress)}
                  {...register("customerAddress")}
                />
                {errors.customerAddress && (
                  <p className="text-xs text-destructive">
                    {errors.customerAddress.message}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Daftar Barang / Jasa */}
          <Card>
            <CardHeader className="pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>Daftar Barang / Jasa</CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Ketik langsung nama barang, jumlah, satuan, dan harga satuan.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append(createEmptyItem())}
                >
                  <Plus className="h-4 w-4" />
                  Tambah Barang
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-3">
              {/* Header Kolom Desktop */}
              <div className="hidden grid-cols-12 gap-3 px-3.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground md:grid">
                <div className="col-span-5 pl-9">Nama Barang / Jasa</div>
                <div className="col-span-3 grid grid-cols-2 gap-3">
                  <span>Qty</span>
                  <span>Satuan</span>
                </div>
                <div className="col-span-2">Harga (Rp)</div>
                <div className="col-span-2 text-right pr-10">Subtotal</div>
              </div>

              {/* Datalist satuan umum */}
              <datalist id="notaku-unit-options">
                {DEFAULT_UNITS.map((unit) => (
                  <option key={unit} value={unit} />
                ))}
              </datalist>

              {/* Baris Item */}
              <div className="space-y-2.5">
                {fields.map((field, index) => (
                  <TransactionItemRow
                    key={field.id}
                    index={index}
                    register={register}
                    errors={errors}
                    quantityValue={watchedItems[index]?.quantity ?? 0}
                    unitPriceValue={watchedItems[index]?.unitPrice ?? 0}
                    canRemove={fields.length > 1}
                    onRemove={() => remove(index)}
                  />
                ))}
              </div>

              {errors.items?.root && (
                <p className="text-xs text-destructive">{errors.items.root.message}</p>
              )}

              {/* Tombol Tambah di Bawah agar Mudah Diakses */}
              <div className="pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full border border-dashed border-border"
                  onClick={() => append(createEmptyItem())}
                >
                  <Plus className="h-4 w-4" />
                  Tambah Barang Lainnya
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Kolom Kanan: Ringkasan & Pembayaran */}
        <div className="lg:col-span-4">
          <TransactionSummaryCard
            itemCount={fields.length}
            totalQuantity={calculation.totalQuantity.toNumber()}
            subtotal={calculation.subtotal.toNumber()}
            total={calculation.total.toNumber()}
            selectedPaymentMethod={watchedPaymentMethod}
            onSelectPaymentMethod={(method) =>
              setValue("paymentMethod", method, { shouldValidate: true })
            }
            register={register}
            errors={errors}
            isSubmitting={isSubmitting}
            submitLabel={mode === "edit" ? "Simpan Perubahan" : "Simpan Transaksi"}
            onPreviewReceipt={storeSettings ? () => setPreviewOpen(true) : undefined}
          />
        </div>
      </form>

      {/* Modal Preview Struk Sebelum Disimpan */}
      {storeSettings && (
        <DraftReceiptPreviewModal
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          draftTransaction={draftTransaction}
          storeSettings={storeSettings}
        />
      )}

      {/* Dialog Sukses Setelah Simpan Transaksi */}
      <Dialog
        open={Boolean(savedTransaction)}
        onOpenChange={(open) => {
          if (!open) {
            void handleStartNewTransaction();
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-accent text-primary">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <DialogTitle>Transaksi Berhasil Disimpan</DialogTitle>
            <DialogDescription>
              Nota telah tersimpan ke database dan siap dicetak.
            </DialogDescription>
          </DialogHeader>

          {savedTransaction && (
            <div className="rounded-lg border border-border bg-background p-4 text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Nomor Nota</span>
                <span className="font-mono font-semibold text-dark">
                  {savedTransaction.invoiceNumber}
                </span>
              </div>
              {savedTransaction.customerName && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Pelanggan</span>
                  <span className="font-medium text-dark">
                    {savedTransaction.customerName}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Qty</span>
                <span className="font-medium text-dark tabular-nums">
                  {formatQuantity(savedTransaction.totalQuantity)} ({savedTransaction.items.length}{" "}
                  item)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Metode Bayar</span>
                <span className="font-medium text-dark">
                  {PAYMENT_METHOD_LABELS[savedTransaction.paymentMethod]}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-2">
                <span className="font-semibold text-dark">Total Pembayaran</span>
                <span className="text-base font-bold text-primary tabular-nums">
                  {formatRupiah(savedTransaction.total)}
                </span>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleStartNewTransaction()}
            >
              <RotateCcw className="h-4 w-4" />
              Buat Nota Baru
            </Button>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button asChild variant="secondary">
                <Link href="/transactions">
                  <History className="h-4 w-4" />
                  Riwayat
                </Link>
              </Button>
              {savedTransaction && (
                <Button asChild>
                  <Link href={`/receipt/${savedTransaction.id}`}>
                    <Printer className="h-4 w-4" />
                    Preview & Cetak Struk
                  </Link>
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

