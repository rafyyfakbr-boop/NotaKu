"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  Bluetooth,
  BluetoothConnected,
  Loader2,
  Printer,
  Radio,
  RefreshCw,
  Scissors,
  Square,
  Unplug,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useBluetoothPrinter } from "@/hooks/use-bluetooth-printer";
import { PrinterStatusBadge } from "@/components/printer/PrinterStatusBadge";
import { BluetoothPermissionNotice } from "@/components/printer/BluetoothPermissionNotice";
import { cn } from "@/lib/utils";
import type {
  BluetoothPrinterDevice,
  PrinterDensity,
  ThermalPaperWidth,
} from "@/services/printer/printer.types";

interface PrinterSettingsClientProps {
  storeName: string;
}

const PAPER_OPTIONS: Array<{ value: ThermalPaperWidth; label: string; hint: string }> = [
  { value: "58mm", label: "58 mm", hint: "32 karakter / baris" },
  { value: "80mm", label: "80 mm", hint: "48 karakter / baris" },
];

const DENSITY_OPTIONS: Array<{ value: PrinterDensity; label: string }> = [
  { value: "light", label: "Ringan" },
  { value: "normal", label: "Normal" },
  { value: "dark", label: "Gelap" },
];

export function PrinterSettingsClient({ storeName }: PrinterSettingsClientProps) {
  const {
    isNativeAvailable,
    state,
    preferences,
    permissionStatus,
    devices,
    isLoadingDevices,
    isScanning,
    refreshPermissionStatus,
    requestPermissions,
    refreshPairedDevices,
    scanDevices,
    stopScan,
    connect,
    disconnect,
    reconnectLast,
    updatePreferences,
    testPrint,
  } = useBluetoothPrinter();

  React.useEffect(() => {
    if (isNativeAvailable && permissionStatus?.granted && permissionStatus.bluetoothEnabled) {
      void refreshPairedDevices().catch(() => {
        // Error ditangani pada interaksi manual pengguna
      });
    }
  }, [
    isNativeAvailable,
    permissionStatus?.granted,
    permissionStatus?.bluetoothEnabled,
    refreshPairedDevices,
  ]);

  const handleRequestPermissions = async () => {
    try {
      const next = await requestPermissions();
      if (next.granted) {
        toast.success("Izin Bluetooth berhasil diberikan");
        if (next.bluetoothEnabled) {
          await refreshPairedDevices();
        }
      } else {
        toast.error("Izin Bluetooth belum diberikan");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal meminta izin Bluetooth");
    }
  };

  const handleLoadPaired = async () => {
    try {
      const list = await refreshPairedDevices();
      if (list.length === 0) {
        toast.info(
          "Belum ada perangkat Bluetooth yang dipasangkan. Pasangkan printer lewat Pengaturan Bluetooth HP atau gunakan tombol Scan."
        );
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memuat daftar printer");
    }
  };

  const handleScan = async () => {
    try {
      const list = await scanDevices();
      toast.success(`Pemindaian selesai (${list.length} perangkat ditemukan)`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memindai perangkat Bluetooth");
    }
  };

  const handleConnect = async (device: BluetoothPrinterDevice) => {
    try {
      const connected = await connect(device);
      toast.success(`Terhubung ke ${connected.name}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal terhubung ke printer");
    }
  };

  const handleDisconnect = async () => {
    try {
      await disconnect();
      toast.success("Koneksi printer diputuskan");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memutus koneksi printer");
    }
  };

  const handleReconnectLast = async () => {
    try {
      const connected = await reconnectLast();
      toast.success(`Terhubung kembali ke ${connected.name}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menghubungkan ulang printer");
    }
  };

  const handleTestPrint = async () => {
    try {
      await testPrint(storeName);
      toast.success("Test print berhasil dikirim ke printer Bluetooth");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Test print gagal");
    }
  };

  const isBusy = state.status === "connecting" || state.status === "printing";

  return (
    <div className="space-y-6">
      <BluetoothPermissionNotice
        isNativeAvailable={isNativeAvailable}
        permissionStatus={permissionStatus}
        onRequestPermissions={() => void handleRequestPermissions()}
        onRecheck={() => void refreshPermissionStatus()}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Kolom Kiri: Status Koneksi & Daftar Perangkat */}
        <div className="space-y-6 lg:col-span-7">
          {/* Status Koneksi & Printer Terakhir */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>Status Printer Bluetooth</CardTitle>
                  <CardDescription>
                    Bluetooth Classic SPP (ESC/POS) untuk printer thermal Android.
                  </CardDescription>
                </div>
                <PrinterStatusBadge status={state.status} />
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {state.connectedDevice ? (
                <div className="flex flex-col gap-3 rounded-lg border border-primary/25 bg-accent p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <BluetoothConnected className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-dark">
                        {state.connectedDevice.name}
                      </p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {state.connectedDevice.address} · Classic SPP
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => void handleTestPrint()}
                      disabled={isBusy}
                    >
                      {state.status === "printing" ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Printer className="h-4 w-4" />
                      )}
                      Test Print
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleDisconnect()}
                      disabled={isBusy}
                    >
                      <Unplug className="h-4 w-4" />
                      Putuskan
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border bg-background/60 p-4 text-sm text-muted-foreground">
                  Belum ada printer yang terhubung saat ini. Pilih perangkat di bawah
                  untuk menghubungkan.
                </div>
              )}

              {state.lastError && (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {state.lastError}
                </p>
              )}

              {/* Last Connected Printer */}
              {preferences.lastPrinter && (
                <>
                  <Separator />
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        Printer Terakhir Terhubung
                      </p>
                      <p className="mt-0.5 text-sm font-medium text-dark">
                        {preferences.lastPrinter.name}{" "}
                        <span className="font-mono text-xs text-muted-foreground">
                          ({preferences.lastPrinter.address})
                        </span>
                      </p>
                    </div>

                    {!state.connectedDevice && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!isNativeAvailable || isBusy}
                        onClick={() => void handleReconnectLast()}
                      >
                        <Bluetooth className="h-4 w-4" />
                        Hubungkan Ulang
                      </Button>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Daftar Perangkat Paired & Scan */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>Daftar Printer Bluetooth</CardTitle>
                  <CardDescription>
                    Tampilkan perangkat yang sudah dipasangkan atau pindai perangkat di
                    sekitar.
                  </CardDescription>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!isNativeAvailable || isLoadingDevices || isScanning}
                    onClick={() => void handleLoadPaired()}
                  >
                    {isLoadingDevices ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                    Perangkat Paired
                  </Button>

                  {isScanning ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => void stopScan()}
                    >
                      <Square className="h-3.5 w-3.5" />
                      Hentikan Scan
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      disabled={!isNativeAvailable || isLoadingDevices}
                      onClick={() => void handleScan()}
                    >
                      <Radio className="h-4 w-4" />
                      Scan Perangkat
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {!isNativeAvailable ? (
                <p className="rounded-md border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
                  Daftar perangkat Bluetooth akan tampil saat dibuka melalui Aplikasi
                  Android NotaKu.
                </p>
              ) : devices.length === 0 ? (
                <p className="rounded-md border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
                  {isScanning || isLoadingDevices
                    ? "Mencari perangkat Bluetooth..."
                    : "Belum ada perangkat tampil. Tekan 'Perangkat Paired' atau 'Scan Perangkat'."}
                </p>
              ) : (
                <div className="divide-y divide-border rounded-md border border-border">
                  {devices.map((device) => {
                    const isCurrent =
                      state.connectedDevice?.address === device.address;

                    return (
                      <div
                        key={device.address}
                        className="flex flex-wrap items-center justify-between gap-3 p-3.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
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

                        {isCurrent ? (
                          <Badge variant="default">Aktif</Badge>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => void handleConnect(device)}
                          >
                            {state.status === "connecting" ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Bluetooth className="h-4 w-4" />
                            )}
                            Hubungkan
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Kolom Kanan: Preferensi Kertas, Densitas & Auto Cut */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Pengaturan Cetak ESC/POS</CardTitle>
              <CardDescription>
                Disimpan khusus untuk perangkat ini agar sesuai dengan printer thermal
                yang digunakan.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              {/* Lebar Kertas */}
              <div className="space-y-2">
                <Label>Lebar Kertas Thermal</Label>
                <div className="grid grid-cols-2 gap-2">
                  {PAPER_OPTIONS.map((option) => {
                    const active = preferences.paperWidth === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          updatePreferences({ paperWidth: option.value });
                          toast.success(`Lebar kertas Bluetooth diatur ke ${option.label}`);
                        }}
                        className={cn(
                          "rounded-md border p-3 text-left transition-colors cursor-pointer",
                          active
                            ? "border-primary bg-accent text-accent-foreground"
                            : "border-border bg-surface text-foreground hover:bg-secondary"
                        )}
                      >
                        <div className="text-sm font-semibold">{option.label}</div>
                        <div className="text-xs text-muted-foreground">
                          {option.hint}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Kepadatan Cetak (Opsional) */}
              <div className="space-y-2">
                <Label>Kepadatan Cetak (Print Density)</Label>
                <div className="grid grid-cols-3 gap-2">
                  {DENSITY_OPTIONS.map((option) => {
                    const active = preferences.density === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updatePreferences({ density: option.value })}
                        className={cn(
                          "h-10 rounded-md border px-2 text-xs font-medium transition-colors cursor-pointer",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-surface text-foreground hover:bg-secondary"
                        )}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  Dukungan kepadatan cetak bergantung pada firmware printer thermal Anda.
                  Gunakan <strong>Normal</strong> jika hasil cetak sudah jelas.
                </p>
              </div>

              {/* Auto Cut (Opsional) */}
              <div className="flex items-start justify-between gap-3 rounded-lg border border-border p-3.5">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-sm font-medium text-dark">
                    <Scissors className="h-4 w-4 text-muted-foreground" />
                    Auto Cut (Potong Otomatis)
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Aktifkan hanya jika printer 80 mm Anda memiliki pemotong kertas
                    otomatis.
                  </p>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant={preferences.autoCut ? "default" : "outline"}
                  aria-pressed={preferences.autoCut}
                  onClick={() =>
                    updatePreferences({ autoCut: !preferences.autoCut })
                  }
                >
                  {preferences.autoCut ? "Aktif" : "Nonaktif"}
                </Button>
              </div>

              <Separator />

              <Button
                type="button"
                className="w-full"
                disabled={!isNativeAvailable || !state.connectedDevice || isBusy}
                onClick={() => void handleTestPrint()}
              >
                {state.status === "printing" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Mengirim Test Print...
                  </>
                ) : (
                  <>
                    <Printer className="h-4 w-4" />
                    Kirim Test Print ({preferences.paperWidth})
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

