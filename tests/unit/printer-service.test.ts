import { describe, expect, it } from "vitest";
import {
  isNativeBluetoothSupported,
  isValidBluetoothAddress,
  normalizeNativeDevice,
  validateBluetoothAddress,
  validatePayloadSize,
} from "@/services/printer/printer.bridge";
import { PrinterError } from "@/services/printer/printer.errors";
import { printerService } from "@/services/printer/printer.service";

describe("Bluetooth Printer Bridge Validation & Web Fallback", () => {
  it("memvalidasi format alamat MAC Bluetooth dengan ketat", () => {
    expect(isValidBluetoothAddress("AA:BB:CC:11:22:33")).toBe(true);
    expect(isValidBluetoothAddress("aa:bb:cc:dd:ee:ff")).toBe(true);
    expect(isValidBluetoothAddress("invalid-mac")).toBe(false);
    expect(isValidBluetoothAddress("AA:BB:CC")).toBe(false);

    expect(validateBluetoothAddress("aa:bb:cc:11:22:33")).toBe("AA:BB:CC:11:22:33");
    expect(() => validateBluetoothAddress("not-a-mac")).toThrow(PrinterError);
  });

  it("menolak payload kosong atau melebihi batas maksimum", () => {
    expect(() => validatePayloadSize(0)).toThrow(PrinterError);
    expect(() => validatePayloadSize(300 * 1024)).toThrow(PrinterError);
    expect(() => validatePayloadSize(512)).not.toThrow();
  });

  it("menormalisasi perangkat native dan membuang alamat tidak valid", () => {
    expect(
      normalizeNativeDevice({ name: "RPP02N", address: "00:11:22:33:44:55", bonded: true })
    ).toEqual({
      name: "RPP02N",
      address: "00:11:22:33:44:55",
      bonded: true,
      transport: "classic_spp",
    });

    expect(normalizeNativeDevice({ name: "Bad", address: "12345" })).toBeNull();
  });

  it("mendeteksi lingkungan non-Capacitor (Node/Web) sebagai tidak tersedia secara aman", async () => {
    expect(isNativeBluetoothSupported()).toBe(false);
    expect(printerService.isNativeAvailable()).toBe(false);
    await expect(printerService.listPairedDevices()).rejects.toThrow(PrinterError);
  });
});

