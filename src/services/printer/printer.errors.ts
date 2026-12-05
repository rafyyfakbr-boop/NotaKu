export type PrinterErrorCode =
  | "BRIDGE_UNAVAILABLE"
  | "BLUETOOTH_DISABLED"
  | "PERMISSION_DENIED"
  | "DEVICE_NOT_SELECTED"
  | "INVALID_DEVICE_ADDRESS"
  | "CONNECTION_FAILED"
  | "DISCONNECT_FAILED"
  | "PRINT_FAILED"
  | "EMPTY_PAYLOAD"
  | "PAYLOAD_TOO_LARGE";

export class PrinterError extends Error {
  public readonly code: PrinterErrorCode;

  constructor(code: PrinterErrorCode, message: string) {
    super(message);
    this.name = "PrinterError";
    this.code = code;
  }
}

export function normalizePrinterError(
  error: unknown,
  fallbackCode: PrinterErrorCode = "PRINT_FAILED",
  fallbackMessage = "Terjadi kesalahan saat berkomunikasi dengan printer Bluetooth."
): PrinterError {
  if (error instanceof PrinterError) {
    return error;
  }

  if (error instanceof Error && error.message.trim()) {
    return new PrinterError(fallbackCode, error.message);
  }

  return new PrinterError(fallbackCode, fallbackMessage);
}

