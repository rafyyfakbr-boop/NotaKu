import type { StoreSettingsDTO, TransactionDTO } from "@/types";
import {
  isNativeBluetoothSupported,
  requireNativeBluetoothBridge,
  validatePayloadSize,
} from "./printer.bridge";
import {
  connectBluetoothPrinter,
  disconnectBluetoothPrinter,
  getActiveBluetoothConnection,
  loadPrinterPreferences,
  savePrinterPreferences,
} from "./printer.connection";
import {
  checkBluetoothPermissionState,
  discoverNearbyBluetoothPrinters,
  getPairedBluetoothPrinters,
  requestBluetoothPermissionState,
  stopBluetoothDiscovery,
} from "./printer.discovery";
import { uint8ArrayToBase64 } from "./printer.escpos";
import { normalizePrinterError, PrinterError } from "./printer.errors";
import {
  buildReceiptEscPosPayload,
  buildTestPrintEscPosPayload,
} from "./printer.formatter";
import type {
  BluetoothPermissionStatus,
  BluetoothPrinterDevice,
  PrinterPreferences,
  PrinterServiceState,
  PrintReceiptOptions,
} from "./printer.types";

type StateListener = (state: PrinterServiceState) => void;

class BluetoothPrinterService {
  private state: PrinterServiceState = {
    status: "not_connected",
    connectedDevice: null,
    lastError: null,
  };

  private readonly listeners = new Set<StateListener>();

  private setState(partial: Partial<PrinterServiceState>): void {
    this.state = {
      ...this.state,
      ...partial,
    };
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  public isNativeAvailable(): boolean {
    return isNativeBluetoothSupported();
  }

  public getState(): PrinterServiceState {
    return this.state;
  }

  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getPreferences(): PrinterPreferences {
    return loadPrinterPreferences();
  }

  public updatePreferences(
    partial: Partial<PrinterPreferences>
  ): PrinterPreferences {
    const next: PrinterPreferences = {
      ...loadPrinterPreferences(),
      ...partial,
    };
    savePrinterPreferences(next);
    return next;
  }

  public async checkPermissions(): Promise<BluetoothPermissionStatus> {
    return checkBluetoothPermissionState();
  }

  public async requestPermissions(): Promise<BluetoothPermissionStatus> {
    return requestBluetoothPermissionState();
  }

  public async syncConnectionStatus(): Promise<PrinterServiceState> {
    if (!this.isNativeAvailable()) {
      this.setState({
        status: "not_connected",
        connectedDevice: null,
      });
      return this.state;
    }

    const active = await getActiveBluetoothConnection();
    if (active) {
      this.setState({
        status: "connected",
        connectedDevice: active,
        lastError: null,
      });
    } else if (this.state.status === "connected") {
      this.setState({
        status: "not_connected",
        connectedDevice: null,
      });
    }

    return this.state;
  }

  public async listPairedDevices(): Promise<BluetoothPrinterDevice[]> {
    return getPairedBluetoothPrinters();
  }

  public async scanDevices(): Promise<BluetoothPrinterDevice[]> {
    return discoverNearbyBluetoothPrinters();
  }

  public async stopScan(): Promise<void> {
    return stopBluetoothDiscovery();
  }

  public async connect(
    device: BluetoothPrinterDevice
  ): Promise<BluetoothPrinterDevice> {
    this.setState({ status: "connecting", lastError: null });

    try {
      const connected = await connectBluetoothPrinter(device);
      this.setState({
        status: "connected",
        connectedDevice: connected,
        lastError: null,
      });
      return connected;
    } catch (error) {
      const normalized = normalizePrinterError(error, "CONNECTION_FAILED");
      this.setState({
        status: "not_connected",
        connectedDevice: null,
        lastError: normalized.message,
      });
      throw normalized;
    }
  }

  public async disconnect(): Promise<void> {
    try {
      await disconnectBluetoothPrinter();
      this.setState({
        status: "not_connected",
        connectedDevice: null,
        lastError: null,
      });
    } catch (error) {
      const normalized = normalizePrinterError(error, "DISCONNECT_FAILED");
      this.setState({ lastError: normalized.message });
      throw normalized;
    }
  }

  public async reconnectLastPrinter(): Promise<BluetoothPrinterDevice> {
    const prefs = loadPrinterPreferences();
    if (!prefs.lastPrinter) {
      throw new PrinterError(
        "DEVICE_NOT_SELECTED",
        "Belum ada printer yang dipilih. Pilih printer Bluetooth terlebih dahulu."
      );
    }
    return this.connect(prefs.lastPrinter);
  }

  public async printRawPayload(payload: Uint8Array): Promise<void> {
    validatePayloadSize(payload.byteLength);

    // Cek koneksi aktif; jika belum terhubung coba reconnect ke printer yang dipilih pengguna
    let active = await getActiveBluetoothConnection();
    if (!active) {
      const prefs = loadPrinterPreferences();
      if (!prefs.lastPrinter) {
        throw new PrinterError(
          "DEVICE_NOT_SELECTED",
          "Belum ada printer Bluetooth yang terhubung. Pilih printer terlebih dahulu."
        );
      }
      active = await this.connect(prefs.lastPrinter);
    } else if (this.state.status !== "connected") {
      this.setState({
        status: "connected",
        connectedDevice: active,
      });
    }

    this.setState({ status: "printing", lastError: null });

    try {
      const bridge = requireNativeBluetoothBridge();
      const base64Data = uint8ArrayToBase64(payload);
      await bridge.writeBase64({ data: base64Data });

      this.setState({
        status: "connected",
        connectedDevice: active,
        lastError: null,
      });
    } catch (error) {
      const normalized = normalizePrinterError(
        error,
        "PRINT_FAILED",
        "Gagal mengirim data cetak ke printer Bluetooth."
      );
      this.setState({
        status: "print_failed",
        lastError: normalized.message,
      });
      throw normalized;
    }
  }

  public async printReceipt(
    transaction: TransactionDTO,
    storeSettings: StoreSettingsDTO,
    overrideOptions?: Partial<PrintReceiptOptions>
  ): Promise<void> {
    const prefs = loadPrinterPreferences();
    const options: PrintReceiptOptions = {
      paperWidth: overrideOptions?.paperWidth ?? prefs.paperWidth,
      density: overrideOptions?.density ?? prefs.density,
      autoCut: overrideOptions?.autoCut ?? prefs.autoCut,
    };

    const payload = buildReceiptEscPosPayload(transaction, storeSettings, options);
    await this.printRawPayload(payload);
  }

  public async testPrint(storeName: string): Promise<void> {
    const prefs = loadPrinterPreferences();
    const payload = buildTestPrintEscPosPayload(storeName, {
      paperWidth: prefs.paperWidth,
      density: prefs.density,
      autoCut: prefs.autoCut,
    });
    await this.printRawPayload(payload);
  }
}

export const printerService = new BluetoothPrinterService();

