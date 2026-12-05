"use client";

import * as React from "react";
import { printerService } from "@/services/printer/printer.service";
import {
  DEFAULT_PRINTER_PREFERENCES,
  type BluetoothPermissionStatus,
  type BluetoothPrinterDevice,
  type PrinterPreferences,
  type PrinterServiceState,
  type PrintReceiptOptions,
} from "@/services/printer/printer.types";
import type { StoreSettingsDTO, TransactionDTO } from "@/types";

export function useBluetoothPrinter() {
  const [isNativeAvailable, setIsNativeAvailable] = React.useState(false);
  const [state, setState] = React.useState<PrinterServiceState>(() =>
    printerService.getState()
  );
  const [preferences, setPreferences] = React.useState<PrinterPreferences>(
    DEFAULT_PRINTER_PREFERENCES
  );
  const [permissionStatus, setPermissionStatus] =
    React.useState<BluetoothPermissionStatus | null>(null);
  const [devices, setDevices] = React.useState<BluetoothPrinterDevice[]>([]);
  const [isLoadingDevices, setIsLoadingDevices] = React.useState(false);
  const [isScanning, setIsScanning] = React.useState(false);

  React.useEffect(() => {
    const native = printerService.isNativeAvailable();
    setIsNativeAvailable(native);
    setPreferences(printerService.getPreferences());

    const unsubscribe = printerService.subscribe((nextState) => {
      setState(nextState);
    });

    if (native) {
      void printerService.syncConnectionStatus();
      void printerService
        .checkPermissions()
        .then((status) => setPermissionStatus(status))
        .catch(() => {
          setPermissionStatus(null);
        });
    }

    return unsubscribe;
  }, []);

  const refreshPermissionStatus = React.useCallback(async () => {
    if (!printerService.isNativeAvailable()) return null;
    const status = await printerService.checkPermissions();
    setPermissionStatus(status);
    return status;
  }, []);

  const requestPermissions = React.useCallback(async () => {
    const status = await printerService.requestPermissions();
    setPermissionStatus(status);
    return status;
  }, []);

  const refreshPairedDevices = React.useCallback(async () => {
    setIsLoadingDevices(true);
    try {
      const list = await printerService.listPairedDevices();
      setDevices(list);
      await refreshPermissionStatus();
      return list;
    } finally {
      setIsLoadingDevices(false);
    }
  }, [refreshPermissionStatus]);

  const scanDevices = React.useCallback(async () => {
    setIsScanning(true);
    try {
      const list = await printerService.scanDevices();
      setDevices(list);
      await refreshPermissionStatus();
      return list;
    } finally {
      setIsScanning(false);
    }
  }, [refreshPermissionStatus]);

  const stopScan = React.useCallback(async () => {
    await printerService.stopScan();
    setIsScanning(false);
  }, []);

  const connect = React.useCallback(async (device: BluetoothPrinterDevice) => {
    const connected = await printerService.connect(device);
    setPreferences(printerService.getPreferences());
    return connected;
  }, []);

  const disconnect = React.useCallback(async () => {
    await printerService.disconnect();
  }, []);

  const reconnectLast = React.useCallback(async () => {
    const connected = await printerService.reconnectLastPrinter();
    setPreferences(printerService.getPreferences());
    return connected;
  }, []);

  const updatePreferences = React.useCallback(
    (partial: Partial<PrinterPreferences>) => {
      const next = printerService.updatePreferences(partial);
      setPreferences(next);
      return next;
    },
    []
  );

  const testPrint = React.useCallback(async (storeName: string) => {
    await printerService.testPrint(storeName);
  }, []);

  const printReceipt = React.useCallback(
    async (
      transaction: TransactionDTO,
      storeSettings: StoreSettingsDTO,
      overrideOptions?: Partial<PrintReceiptOptions>
    ) => {
      await printerService.printReceipt(
        transaction,
        storeSettings,
        overrideOptions
      );
    },
    []
  );

  return {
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
    printReceipt,
  };
}

