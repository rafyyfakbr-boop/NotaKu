export type ThermalPaperWidth = "58mm" | "80mm";

export type PrinterDensity = "light" | "normal" | "dark";

export type PrinterTransportType = "classic_spp" | "ble";

export type PrinterConnectionStatus =
  | "not_connected"
  | "connecting"
  | "connected"
  | "printing"
  | "print_failed";

export interface BluetoothPrinterDevice {
  name: string;
  address: string;
  bonded: boolean;
  transport: PrinterTransportType;
}

export interface PrinterPreferences {
  lastPrinter: BluetoothPrinterDevice | null;
  paperWidth: ThermalPaperWidth;
  density: PrinterDensity;
  autoCut: boolean;
}

export interface BluetoothPermissionStatus {
  granted: boolean;
  bluetoothEnabled: boolean;
  canScan: boolean;
}

export interface PrintReceiptOptions {
  paperWidth: ThermalPaperWidth;
  density?: PrinterDensity;
  autoCut?: boolean;
}

export interface PrinterServiceState {
  status: PrinterConnectionStatus;
  connectedDevice: BluetoothPrinterDevice | null;
  lastError: string | null;
}

export const DEFAULT_PRINTER_PREFERENCES: PrinterPreferences = {
  lastPrinter: null,
  paperWidth: "80mm",
  density: "normal",
  autoCut: false,
};

export const PAPER_WIDTH_COLUMNS: Record<ThermalPaperWidth, number> = {
  "58mm": 32,
  "80mm": 48,
};

