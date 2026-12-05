"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Bluetooth,
  BluetoothConnected,
  Loader2,
  Printer,
  RefreshCw,
  Settings,
} from "lucide-react";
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
import { useBluetoothPrinter } from "@/hooks/use-bluetooth-printer";
import { PrinterStatusBadge } from "@/components/printer/PrinterStatusBadge";
import { BluetoothPermissionNotice } from "@/components/printer/BluetoothPermissionNotice";
import { PrintLoadingOverlay } from "@/components/receipt/PrintLoadingOverlay";
import { PrinterError } from "@/services/printer/printer.errors";
import type {
  BluetoothPrinterDevice,
  ThermalPaperWidth,
} from "@/services/printer/printer.types";
import type { PaperSize, StoreSettingsDTO, TransactionDTO } from "@/types";

interface BluetoothPrintButtonProps {
  transaction: TransactionDTO;
  storeSettings: StoreSettingsDTO;
  selectedPaperSize: PaperSize;
  onFallbackBrowserPrint?: () => void;
  size?: "sm" | "default";
  showLoadingOverlay?: boolean;
}

function toThermalPaperWidth(
  paperSize: PaperSize,
  fallback: ThermalPaperWidth
): ThermalPaperWidth {
  if (paperSize === "58mm" || paperSize === "80mm") {
    return paperSize;
  }
  return fallback;
}

export function BluetoothPrintButton({
  transaction,
  storeSettings,
  selectedPaperSize,
  onFallbackBrowserPrint,
  size = "sm",
  showLoadingOverlay = true,
}: BluetoothPrintButtonProps) {
  const {
    isNativeAvailable,
    state,
    preferences,
    permissionStatus,
    devices,
    isLoadingDevices,
    refreshPermissionStatus,
    requestPermissions,
    refreshPairedDevices,
    connect,
    printReceipt,
  } = useBluetoothPrinter();

  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [fallbackNoticeOpen, setFallbackNoticeOpen] = React.useState(false);

  const thermalWidth = toThermalPaperWidth(
    selectedPaperSize,
    preferences.paperWidth
  );

  const executePrint = async () => {
    try {
      await printReceipt(transaction, storeSettings, {
        paperWidth: thermalWidth,
      });
      toast.success(
        `Nota ${transaction.invoiceNumber} berhasil dicetak via Bluetooth (${thermalWidth})`
      );
      setPickerOpen(false);
    } catch (error) {
      if (
        error instanceof PrinterError &&
        (error.code === "DEVICE_NOT_SELECTED" ||
          error.code === "PERMISSION_DENIED" ||
          error.code === "BLUETOOTH_DISABLED")
      ) {
        setPickerOpen(true);
        toast.info(error.message);
        return;
      }

      toast.error(
        error instanceof Error
          ? error.message
          : "Gagal mencetak ke printer Bluetooth. Transaksi Anda tetap aman tersimpan."
      );
    }
  };

  const handleClickPrintBluetooth = async () => {
    if (!isNativeAvailable) {
      setFallbackNoticeOpen(true);
      return;
    }

    if (state.status === "connected" && state.connectedDevice) {
      await executePrint();
      return;
    }

    // Jika belum terhubung, buka pemilih printer terlebih dahulu
    setPickerOpen(true);
    try {
      const perm = await refreshPermissionStatus();
      if (perm?.granted && perm.bluetoothEnabled) {
        await refreshPairedDevices();
      }
    } catch {
      // Ditampilkan melalui BluetoothPermissionNotice di dalam dialog
    }
  };

  const handleSelectAndPrint = async (device: BluetoothPrinterDevice) => {
    try {
      await connect(device);
      await executePrint();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Gagal terhubung ke printer yang dipilih."
      );
    }
  };

  const isBusy = state.status === "connecting" || state.status === "printing";

  return (
    <>
      <Button
        type="button"
        size={size}
        onClick={() => void handleClickPrintBluetooth()}
        disabled={isBusy}
      >
        {isBusy ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : state.connectedDevice ? (
          <BluetoothConnected className="h-4 w-4" />
        ) : (
          <Bluetooth className="h-4 w-4" />
        )}
        {state.status === "printing"
          ? "Mencetak..."
          : state.status === "connecting"
            ? "Menghubungkan..."
            : "Print Bluetooth"}
      </Button>

      {/* Dialog Pilih Printer Bluetooth (Native Android Capacitor) */}
      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center justify-between gap-2 pr-6">
              <DialogTitle>Pilih Printer Bluetooth</DialogTitle>
              <PrinterStatusBadge status={state.status} />
            </div>
            <DialogDescription>
              Pilih printer thermal untuk mencetak nota {transaction.invoiceNumber} (
              {thermalWidth}).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <BluetoothPermissionNotice
              isNativeAvailable={isNativeAvailable}
              permissionStatus={permissionStatus}
              onRequestPermissions={async () => {
                const res = await requestPermissions();
                if (res.granted && res.bluetoothEnabled) {
                  await refreshPairedDevices();
                }
              }}
              onRecheck={() => void refreshPermissionStatus()}
            />

            {preferences.lastPrinter && (
              <div className="flex items-center justify-between gap-2 rounded-md border border-primary/25 bg-accent p-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-foreground">
                    Printer Terakhir
                  </p>
                  <p className="truncate text-sm font-semibold text-dark">
                    {preferences.lastPrinter.name}
                  </p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {preferences.lastPrinter.address}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => {
                    if (preferences.lastPrinter) {
                      void handleSelectAndPrint(preferences.lastPrinter);
                    }
                  }}
                >
                  Cetak
                </Button>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Perangkat Paired
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isLoadingDevices}
                  onClick={() => void refreshPairedDevices()}
                >
                  {isLoadingDevices ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Muat Ulang
                </Button>
              </div>

              {devices.length === 0 ? (
                <p className="rounded-md border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
                  {isLoadingDevices
                    ? "Memuat daftar printer..."
                    : "Belum ada perangkat paired ditemukan. Pasangkan printer di Pengaturan Bluetooth HP atau buka Pengaturan Printer."}
                </p>
              ) : (
                <div className="max-h-56 divide-y divide-border overflow-y-auto rounded-md border border-border">
                  {devices.map((device) => (
                    <div
                      key={device.address}
                      className="flex items-center justify-between gap-2 p-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-medium text-dark">
                            {device.name}
                          </p>
                          {device.bonded && (
                            <Badge variant="secondary" className="text-[10px]">
                              Paired
                            </Badge>
                          )}
                        </div>
                        <p className="font-mono text-xs text-muted-foreground">
                          {device.address}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleSelectAndPrint(device)}
                      >
                        Pilih &amp; Cetak
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="sm:justify-between">
            <Button asChild variant="ghost" size="sm">
              <Link href="/settings/printer">
                <Settings className="h-4 w-4" />
                Pengaturan Printer
              </Link>
            </Button>
            {onFallbackBrowserPrint && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPickerOpen(false);
                  onFallbackBrowserPrint();
                }}
              >
                <Printer className="h-4 w-4" />
                Browser Print
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Fallback untuk Browser Biasa (Non-Capacitor) */}
      <Dialog open={fallbackNoticeOpen} onOpenChange={setFallbackNoticeOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bluetooth className="h-5 w-5 text-primary" />
              Direct Bluetooth Membutuhkan Aplikasi Android NotaKu
            </DialogTitle>
            <DialogDescription>
              Browser web standar tidak menyediakan akses langsung ke Bluetooth Classic
              SPP printer thermal. Untuk mencetak langsung tanpa dialog print, buka
              NotaKu melalui <strong>Aplikasi Android NotaKu (Capacitor)</strong>.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setFallbackNoticeOpen(false)}
            >
              Tutup
            </Button>
            {onFallbackBrowserPrint && (
              <Button
                type="button"
                onClick={() => {
                  setFallbackNoticeOpen(false);
                  onFallbackBrowserPrint();
                }}
              >
                <Printer className="h-4 w-4" />
                Gunakan Browser Print
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PrintLoadingOverlay
        visible={showLoadingOverlay && isBusy}
        mode="bluetooth"
        title={
          state.status === "connecting"
            ? "Menghubungkan ke Printer"
            : "Mencetak Nota via Bluetooth"
        }
        description={
          state.status === "connecting"
            ? `Membuka koneksi Bluetooth ke ${preferences.lastPrinter?.name ?? "printer thermal"}...`
            : `Mengirim data nota ${transaction.invoiceNumber} (${thermalWidth}) ke ${state.connectedDevice?.name ?? "printer thermal"}.`
        }
      />
    </>
  );
}

