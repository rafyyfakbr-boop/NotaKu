"use client";

import { AlertTriangle, Bluetooth, Info, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BluetoothPermissionStatus } from "@/services/printer/printer.types";

interface BluetoothPermissionNoticeProps {
  isNativeAvailable: boolean;
  permissionStatus: BluetoothPermissionStatus | null;
  onRequestPermissions: () => void;
  onRecheck: () => void;
}

export function BluetoothPermissionNotice({
  isNativeAvailable,
  permissionStatus,
  onRequestPermissions,
  onRecheck,
}: BluetoothPermissionNoticeProps) {
  if (!isNativeAvailable) {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-lg border border-border bg-surface p-4 text-sm"
      >
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <div className="space-y-1">
          <p className="font-semibold text-dark">
            Direct Bluetooth Printing Membutuhkan Aplikasi Android NotaKu
          </p>
          <p className="text-muted-foreground">
            Saat ini Anda membuka NotaKu melalui browser biasa, sehingga bridge Bluetooth
            native tidak tersedia. Anda tetap dapat mengatur preferensi ukuran kertas di
            bawah dan mencetak struk menggunakan <strong>Browser Print</strong>.
          </p>
        </div>
      </div>
    );
  }

  if (permissionStatus && !permissionStatus.granted) {
    return (
      <div
        role="alert"
        className="flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div className="space-y-1">
            <p className="font-semibold text-amber-950">
              Izin Bluetooth Diperlukan (Android 12+)
            </p>
            <p className="text-amber-900/80">
              NotaKu memerlukan izin <strong>Perangkat Terdekat (Bluetooth)</strong> hanya
              untuk menemukan dan mengirim data struk ke printer thermal yang Anda pilih.
              NotaKu tidak mengakses lokasi GPS Anda.
            </p>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={onRequestPermissions}
          className="shrink-0"
        >
          <Bluetooth className="h-4 w-4" />
          Izinkan Bluetooth
        </Button>
      </div>
    );
  }

  if (permissionStatus && !permissionStatus.bluetoothEnabled) {
    return (
      <div
        role="alert"
        className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50/70 p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
          <div className="space-y-1">
            <p className="font-semibold text-red-950">Bluetooth HP Sedang Nonaktif</p>
            <p className="text-red-900/80">
              Aktifkan Bluetooth di pengaturan HP Android Anda dan pastikan printer
              thermal menyala, lalu tekan tombol periksa ulang.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRecheck}
          className="shrink-0"
        >
          Periksa Ulang
        </Button>
      </div>
    );
  }

  return null;
}

