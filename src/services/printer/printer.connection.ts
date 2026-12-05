import {
  isValidBluetoothAddress,
  requireNativeBluetoothBridge,
  validateBluetoothAddress,
} from "./printer.bridge";
import { ensureBluetoothReady } from "./printer.discovery";
import { normalizePrinterError, PrinterError } from "./printer.errors";
import {
  DEFAULT_PRINTER_PREFERENCES,
  type BluetoothPrinterDevice,
  type PrinterDensity,
  type PrinterPreferences,
  type ThermalPaperWidth,
} from "./printer.types";

const STORAGE_KEY = "notaku.bluetooth_printer.preferences.v1";

function isValidPaperWidth(value: unknown): value is ThermalPaperWidth {
  return value === "58mm" || value === "80mm";
}

function isValidDensity(value: unknown): value is PrinterDensity {
  return value === "light" || value === "normal" || value === "dark";
}

function sanitizeStoredDevice(raw: unknown): BluetoothPrinterDevice | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const candidate = raw as Record<string, unknown>;
  const address =
    typeof candidate.address === "string"
      ? candidate.address.trim().toUpperCase()
      : "";

  if (!isValidBluetoothAddress(address)) {
    return null;
  }

  return {
    name:
      typeof candidate.name === "string" && candidate.name.trim()
        ? candidate.name.trim()
        : "Printer Bluetooth",
    address,
    bonded: Boolean(candidate.bonded),
    transport: candidate.transport === "ble" ? "ble" : "classic_spp",
  };
}

/**
 * Menyimpan hanya preferensi printer lokal perangkat (tanpa data transaksi / credential sensitif).
 */
export function loadPrinterPreferences(): PrinterPreferences {
  if (typeof window === "undefined") {
    return { ...DEFAULT_PRINTER_PREFERENCES };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_PRINTER_PREFERENCES };
    }

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      lastPrinter: sanitizeStoredDevice(parsed.lastPrinter),
      paperWidth: isValidPaperWidth(parsed.paperWidth)
        ? parsed.paperWidth
        : DEFAULT_PRINTER_PREFERENCES.paperWidth,
      density: isValidDensity(parsed.density)
        ? parsed.density
        : DEFAULT_PRINTER_PREFERENCES.density,
      autoCut:
        typeof parsed.autoCut === "boolean"
          ? parsed.autoCut
          : DEFAULT_PRINTER_PREFERENCES.autoCut,
    };
  } catch {
    return { ...DEFAULT_PRINTER_PREFERENCES };
  }
}

export function savePrinterPreferences(prefs: PrinterPreferences): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const safePayload: PrinterPreferences = {
      lastPrinter: sanitizeStoredDevice(prefs.lastPrinter),
      paperWidth: isValidPaperWidth(prefs.paperWidth) ? prefs.paperWidth : "80mm",
      density: isValidDensity(prefs.density) ? prefs.density : "normal",
      autoCut: Boolean(prefs.autoCut),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safePayload));
  } catch {
    // Abaikan jika storage penuh / mode privat
  }
}

export async function connectBluetoothPrinter(
  device: BluetoothPrinterDevice
): Promise<BluetoothPrinterDevice> {
  const safeAddress = validateBluetoothAddress(device.address);
  await ensureBluetoothReady();

  try {
    const bridge = requireNativeBluetoothBridge();
    const result = await bridge.connect({ address: safeAddress });
    if (!result.connected) {
      throw new PrinterError(
        "CONNECTION_FAILED",
        `Gagal terhubung ke printer ${device.name}. Pastikan printer menyala dan berada dalam jangkauan.`
      );
    }

    const connectedDevice: BluetoothPrinterDevice = {
      name: result.name?.trim() || device.name || "Printer Bluetooth",
      address: safeAddress,
      bonded: true,
      transport: device.transport,
    };

    const currentPrefs = loadPrinterPreferences();
    savePrinterPreferences({
      ...currentPrefs,
      lastPrinter: connectedDevice,
    });

    return connectedDevice;
  } catch (error) {
    throw normalizePrinterError(
      error,
      "CONNECTION_FAILED",
      `Tidak dapat terhubung ke ${device.name}. Pastikan printer dalam keadaan aktif.`
    );
  }
}

export async function disconnectBluetoothPrinter(): Promise<void> {
  try {
    const bridge = requireNativeBluetoothBridge();
    await bridge.disconnect();
  } catch (error) {
    throw normalizePrinterError(
      error,
      "DISCONNECT_FAILED",
      "Gagal memutus koneksi printer Bluetooth."
    );
  }
}

export async function getActiveBluetoothConnection(): Promise<BluetoothPrinterDevice | null> {
  try {
    const bridge = requireNativeBluetoothBridge();
    const res = await bridge.isConnected();
    if (!res.connected || !res.address || !isValidBluetoothAddress(res.address)) {
      return null;
    }

    return {
      name: res.name?.trim() || "Printer Bluetooth",
      address: res.address.trim().toUpperCase(),
      bonded: true,
      transport: "classic_spp",
    };
  } catch {
    return null;
  }
}

