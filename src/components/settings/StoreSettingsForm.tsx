"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Save, Trash2, Upload } from "lucide-react";
import {
  storeSettingsSchema,
  type StoreSettingsInput,
} from "@/schemas/settings.schema";
import { updateStoreSettingsAction } from "@/actions/settings.actions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ThermalReceipt } from "@/components/receipt/ThermalReceipt";
import { cn } from "@/lib/utils";
import {
  PAPER_SIZES,
  type PaperSize,
  type StoreSettingsDTO,
  type TransactionDTO,
} from "@/types";

interface StoreSettingsFormProps {
  initialSettings: StoreSettingsDTO;
}

const SAMPLE_PREVIEW_TRANSACTION: TransactionDTO = {
  id: "sample-preview",
  invoiceNumber: "NK-20261205-0001",
  customerName: "Paski",
  customerAddress: "Cihuni Purwakarta",
  transactionDate: "2026-12-05T10:00:00.000Z",
  subtotal: 1680000,
  discount: 0,
  tax: 0,
  total: 1680000,
  totalQuantity: 13,
  paymentMethod: "CASH",
  notes: null,
  status: "COMPLETED",
  items: [
    {
      id: "sample-1",
      itemName: "Kandang Perkutut Besi Rajut",
      quantity: 2,
      unit: "Pcs",
      unitPrice: 125000,
      subtotal: 250000,
    },
    {
      id: "sample-2",
      itemName: "Kandang Kutut Fiber Mahkota",
      quantity: 11,
      unit: "Pcs",
      unitPrice: 130000,
      subtotal: 1430000,
    },
  ],
  createdAt: "2026-12-05T10:00:00.000Z",
  updatedAt: "2026-12-05T10:00:00.000Z",
};

const MAX_LOGO_BYTES = 500 * 1024;

export function StoreSettingsForm({ initialSettings }: StoreSettingsFormProps) {
  const [isSaving, setIsSaving] = React.useState(false);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<StoreSettingsInput>({
    resolver: zodResolver(storeSettingsSchema),
    defaultValues: {
      storeName: initialSettings.storeName,
      address: initialSettings.address ?? "",
      phone: initialSettings.phone ?? "",
      logo: initialSettings.logo ?? "",
      bankName: initialSettings.bankName ?? "BCA",
      bankAccountNumber: initialSettings.bankAccountNumber ?? "",
      bankAccountHolder: initialSettings.bankAccountHolder ?? "",
      digitalPaymentName: initialSettings.digitalPaymentName ?? "Dana",
      digitalPaymentNumber: initialSettings.digitalPaymentNumber ?? "",
      digitalPaymentHolder: initialSettings.digitalPaymentHolder ?? "",
      receiptFooter: initialSettings.receiptFooter ?? "",
      paperSize: initialSettings.paperSize,
    },
  });

  const watched = useWatch({ control });
  const selectedPaperSize = (watched.paperSize as PaperSize | undefined) ?? "80mm";
  const currentLogo = watched.logo ?? "";

  const liveStoreSettings: StoreSettingsDTO = {
    id: initialSettings.id,
    storeName: watched.storeName?.trim() || "Nama Toko",
    address: watched.address?.trim() || null,
    phone: watched.phone?.trim() || null,
    logo: currentLogo.trim() || null,
    bankName: watched.bankName?.trim() || null,
    bankAccountNumber: watched.bankAccountNumber?.trim() || null,
    bankAccountHolder: watched.bankAccountHolder?.trim() || null,
    digitalPaymentName: watched.digitalPaymentName?.trim() || null,
    digitalPaymentNumber: watched.digitalPaymentNumber?.trim() || null,
    digitalPaymentHolder: watched.digitalPaymentHolder?.trim() || null,
    receiptFooter: watched.receiptFooter?.trim() || null,
    paperSize: selectedPaperSize,
  };

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("File logo harus berupa gambar (PNG, JPG, WebP)");
      return;
    }

    if (file.size > MAX_LOGO_BYTES) {
      toast.error("Ukuran gambar logo maksimal 500 KB");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setValue("logo", reader.result, { shouldDirty: true, shouldValidate: true });
      }
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const onSubmit = async (data: StoreSettingsInput) => {
    setIsSaving(true);
    try {
      const result = await updateStoreSettingsAction(data);
      if (!result.success) {
        toast.error(result.error ?? "Gagal menyimpan pengaturan toko");
        return;
      }

      toast.success("Pengaturan toko berhasil disimpan");
    } catch {
      toast.error("Terjadi kesalahan saat menyimpan pengaturan toko");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-6 lg:col-span-7"
      >
        {/* Identitas Toko */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Identitas Toko</CardTitle>
            <CardDescription>
              Informasi ini tampil pada bagian atas struk dan sidebar aplikasi.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="storeName">Nama Toko</Label>
              <Input
                id="storeName"
                placeholder="Contoh: Gendis Petshop"
                aria-invalid={Boolean(errors.storeName)}
                {...register("storeName")}
              />
              {errors.storeName && (
                <p className="text-xs text-destructive">{errors.storeName.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="address">Alamat Toko (Opsional)</Label>
              <Textarea
                id="address"
                rows={2}
                placeholder="Jl. Raya Purwakarta No. 10"
                {...register("address")}
              />
              {errors.address && (
                <p className="text-xs text-destructive">{errors.address.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="phone">Nomor Telepon / WA (Opsional)</Label>
                <Input
                  id="phone"
                  placeholder="0812-3456-7890"
                  {...register("phone")}
                />
                {errors.phone && (
                  <p className="text-xs text-destructive">{errors.phone.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Logo Toko (Opsional, maks 500 KB)</Label>
                <div className="flex items-center gap-2">
                  <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-medium text-foreground hover:bg-secondary">
                    <Upload className="h-4 w-4" />
                    <span>Pilih Gambar</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={handleLogoUpload}
                    />
                  </label>

                  {currentLogo && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setValue("logo", "", { shouldDirty: true, shouldValidate: true })
                      }
                      className="text-destructive hover:bg-red-50 hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                      Hapus
                    </Button>
                  )}
                </div>
                {errors.logo && (
                  <p className="text-xs text-destructive">{errors.logo.message}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Informasi Rekening & Dompet Digital */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Informasi Pembayaran di Struk (Opsional)</CardTitle>
            <CardDescription>
              Kosongkan nomor rekening/DANA jika tidak ingin ditampilkan pada struk.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Rekening Bank (BCA) */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="bankName">Nama Bank</Label>
                <Input id="bankName" placeholder="BCA" {...register("bankName")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bankAccountNumber">Nomor Rekening</Label>
                <Input
                  id="bankAccountNumber"
                  placeholder="3740466762"
                  {...register("bankAccountNumber")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bankAccountHolder">Atas Nama (A/N)</Label>
                <Input
                  id="bankAccountHolder"
                  placeholder="Sulastri"
                  {...register("bankAccountHolder")}
                />
              </div>
            </div>

            {/* Dompet Digital (DANA) */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="digitalPaymentName">Dompet Digital</Label>
                <Input
                  id="digitalPaymentName"
                  placeholder="Dana"
                  {...register("digitalPaymentName")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="digitalPaymentNumber">Nomor DANA</Label>
                <Input
                  id="digitalPaymentNumber"
                  placeholder="0895-4122-33494"
                  {...register("digitalPaymentNumber")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="digitalPaymentHolder">Atas Nama (A/N)</Label>
                <Input
                  id="digitalPaymentHolder"
                  placeholder="Sulastri"
                  {...register("digitalPaymentHolder")}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Pengaturan Struk & Ukuran Kertas */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Pengaturan Cetak &amp; Footer Nota</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="receiptFooter">Footer Nota (Ucapan Terima Kasih)</Label>
              <Textarea
                id="receiptFooter"
                rows={2}
                placeholder="Terima kasih atas kepercayaan Anda"
                {...register("receiptFooter")}
              />
              {errors.receiptFooter && (
                <p className="text-xs text-destructive">
                  {errors.receiptFooter.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Ukuran Kertas Default</Label>
              <div className="grid grid-cols-3 gap-2">
                {PAPER_SIZES.map((size) => {
                  const active = selectedPaperSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() =>
                        setValue("paperSize", size, { shouldValidate: true })
                      }
                      aria-pressed={active}
                      className={cn(
                        "h-10 rounded-md border px-3 text-sm font-medium transition-colors cursor-pointer",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-surface text-foreground hover:bg-secondary"
                      )}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2">
              <Button type="submit" size="lg" disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Simpan Pengaturan
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* Live Preview Struk Berdasarkan Pengaturan */}
      <div className="lg:col-span-5">
        <Card className="lg:sticky lg:top-6">
          <CardHeader className="pb-3">
            <CardTitle>Live Preview Struk ({selectedPaperSize})</CardTitle>
            <CardDescription>
              Perubahan identitas toko langsung terlihat pada tampilan struk.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex justify-center overflow-x-auto rounded-md border border-border bg-slate-100 p-4">
              <div className="rounded-sm border border-border bg-white shadow-xs">
                <ThermalReceipt
                  transaction={SAMPLE_PREVIEW_TRANSACTION}
                  storeSettings={liveStoreSettings}
                  paperSize={selectedPaperSize}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

