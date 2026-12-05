import {
  bridgeCheckPermissions,
  bridgeRequestPermissions,
  normalizeNativeDevice,
  requireNativeBluetoothBridge,
} from "./printer.bridge";
import { normalizePrinterError, PrinterError } from "./printer.errors";
import type {
  BluetoothPermissionStatus,
  BluetoothPrinterDevice,
} from "./printer.types";

function dedupeDevices(devices: BluetoothPrinterDevice[]): BluetoothPrinterDevice[] {
  const map = new Map<string, BluetoothPrinterDevice>();
  for (const device of devices) {
    const existing = map.get(device.address);
    if (!existing || (device.bonded && !existing.bonded)) {
      map.set(device.address, device);
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    if (a.bonded !== b.bonded) {
      return a.bonded ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });
}

export async function checkBluetoothPermissionState(): Promise<BluetoothPermissionStatus> {
  try {
    return await bridgeCheckPermissions();
  } catch (error) {
    throw normalizePrinterError(
      error,
      "PERMISSION_DENIED",
      "Gagal memeriksa status izin Bluetooth."
    );
  }
}

export async function requestBluetoothPermissionState(): Promise<BluetoothPermissionStatus> {
  try {
    return await bridgeRequestPermissions();
  } catch (error) {
    throw normalizePrinterError(
      error,
      "PERMISSION_DENIED",
      "Izin Bluetooth ditolak. Aktifkan izin perangkat terdekat di pengaturan Android."
    );
  }
}

export async function ensureBluetoothReady(): Promise<void> {
  const status = await checkBluetoothPermissionState();

  if (!status.granted) {
    const requested = await requestBluetoothPermissionState();
    if (!requested.granted) {
      throw new PrinterError(
        "PERMISSION_DENIED",
        "Izin Bluetooth diperlukan agar NotaKu dapat terhubung ke printer thermal."
      );
    }
    if (!requested.bluetoothEnabled) {
      throw new PrinterError(
        "BLUETOOTH_DISABLED",
        "Bluetooth HP Android sedang nonaktif. Aktifkan Bluetooth terlebih dahulu."
      );
    }
    return;
  }

  if (!status.bluetoothEnabled) {
    throw new PrinterError(
      "BLUETOOTH_DISABLED",
      "Bluetooth HP Android sedang nonaktif. Aktifkan Bluetooth terlebih dahulu."
    );
  }
}

export async function getPairedBluetoothPrinters(): Promise<BluetoothPrinterDevice[]> {
  await ensureBluetoothReady();

  try {
    const bridge = requireNativeBluetoothBridge();
    const response = await bridge.getBondedDevices();
    const normalized = response.devices
      .map((item) => normalizeNativeDevice({ ...item, bonded: true }))
      .filter((item): item is BluetoothPrinterDevice => item !== null);
    return dedupeDevices(normalized);
  } catch (error) {
    throw normalizePrinterError(
      error,
      "CONNECTION_FAILED",
      "Gagal membaca daftar printer Bluetooth yang sudah dipasangkan."
    );
  }
}

export async function discoverNearbyBluetoothPrinters(): Promise<
  BluetoothPrinterDevice[]
> {
  await ensureBluetoothReady();

  try {
    const bridge = requireNativeBluetoothBridge();
    const response = await bridge.startDiscovery();
    const normalized = response.devices
      .map(normalizeNativeDevice)
      .filter((item): item is BluetoothPrinterDevice => item !== null);
    return dedupeDevices(normalized);
  } catch (error) {
    throw normalizePrinterError(
      error,
      "CONNECTION_FAILED",
      "Gagal memindai perangkat Bluetooth di sekitar."
    );
  }
}

export async function stopBluetoothDiscovery(): Promise<void> {
  try {
    const bridge = requireNativeBluetoothBridge();
    await bridge.stopDiscovery();
  } catch {
    // Abaikan error saat menghentikan scan yang sudah berhenti
  }
}

