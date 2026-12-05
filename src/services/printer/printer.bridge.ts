import { Capacitor, registerPlugin } from "@capacitor/core";
import { PrinterError } from "./printer.errors";
import type {
  BluetoothPermissionStatus,
  BluetoothPrinterDevice,
} from "./printer.types";

export interface NativeBluetoothDevicePayload {
  name?: string;
  address: string;
  bonded?: boolean;
}

export interface NotaKuBluetoothPrinterPlugin {
  isBluetoothEnabled(): Promise<{ enabled: boolean }>;
  checkBluetoothPermissions(): Promise<{
    granted: boolean;
    bluetoothEnabled: boolean;
    canScan: boolean;
  }>;
  requestBluetoothPermissions(): Promise<{
    granted: boolean;
    bluetoothEnabled: boolean;
    canScan: boolean;
  }>;
  getBondedDevices(): Promise<{ devices: NativeBluetoothDevicePayload[] }>;
  startDiscovery(): Promise<{ devices: NativeBluetoothDevicePayload[] }>;
  stopDiscovery(): Promise<void>;
  connect(options: { address: string }): Promise<{
    connected: boolean;
    name?: string;
    address: string;
  }>;
  disconnect(): Promise<void>;
  isConnected(): Promise<{
    connected: boolean;
    name?: string;
    address?: string;
  }>;
  writeBase64(options: { data: string }): Promise<void>;
}

const PLUGIN_NAME = "NotaKuBluetoothPrinter";
const MAC_ADDRESS_REGEX = /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/;
const MAX_PAYLOAD_BYTES = 256 * 1024; // 256 KB batas aman untuk buffer thermal printer

const nativePlugin = registerPlugin<NotaKuBluetoothPrinterPlugin>(PLUGIN_NAME);

export function isValidBluetoothAddress(address: string): boolean {
  return MAC_ADDRESS_REGEX.test(address.trim());
}

export function validateBluetoothAddress(address: string): string {
  const normalized = address.trim().toUpperCase();
  if (!isValidBluetoothAddress(normalized)) {
    throw new PrinterError(
      "INVALID_DEVICE_ADDRESS",
      "Alamat perangkat Bluetooth tidak valid."
    );
  }
  return normalized;
}

export function validatePayloadSize(byteLength: number): void {
  if (byteLength <= 0) {
    throw new PrinterError("EMPTY_PAYLOAD", "Data cetak struk kosong.");
  }
  if (byteLength > MAX_PAYLOAD_BYTES) {
    throw new PrinterError(
      "PAYLOAD_TOO_LARGE",
      "Ukuran data struk melebihi batas maksimum pengiriman Bluetooth."
    );
  }
}

export function isNativeBluetoothSupported(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    return (
      Capacitor.isNativePlatform() && Capacitor.isPluginAvailable(PLUGIN_NAME)
    );
  } catch {
    return false;
  }
}

export function requireNativeBluetoothBridge(): NotaKuBluetoothPrinterPlugin {
  if (!isNativeBluetoothSupported()) {
    throw new PrinterError(
      "BRIDGE_UNAVAILABLE",
      "Direct Bluetooth printing hanya tersedia pada aplikasi Android NotaKu (Capacitor). Gunakan Browser Print saat membuka melalui browser biasa."
    );
  }
  return nativePlugin;
}

export function normalizeNativeDevice(
  raw: NativeBluetoothDevicePayload
): BluetoothPrinterDevice | null {
  const address = raw.address?.trim().toUpperCase();
  if (!address || !isValidBluetoothAddress(address)) {
    return null;
  }

  return {
    name: raw.name?.trim() || "Printer Bluetooth",
    address,
    bonded: Boolean(raw.bonded),
    transport: "classic_spp",
  };
}

export async function bridgeCheckPermissions(): Promise<BluetoothPermissionStatus> {
  const bridge = requireNativeBluetoothBridge();
  return bridge.checkBluetoothPermissions();
}

export async function bridgeRequestPermissions(): Promise<BluetoothPermissionStatus> {
  const bridge = requireNativeBluetoothBridge();
  return bridge.requestBluetoothPermissions();
}

