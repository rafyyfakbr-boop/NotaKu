"use client";

import {
  AlertCircle,
  Bluetooth,
  BluetoothConnected,
  BluetoothOff,
  Loader2,
  Printer,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { PrinterConnectionStatus } from "@/services/printer/printer.types";

interface PrinterStatusBadgeProps {
  status: PrinterConnectionStatus;
}

export function PrinterStatusBadge({ status }: PrinterStatusBadgeProps) {
  switch (status) {
    case "connected":
      return (
        <Badge variant="default" className="gap-1.5">
          <BluetoothConnected className="h-3.5 w-3.5" />
          Terhubung
        </Badge>
      );
    case "connecting":
      return (
        <Badge variant="warning" className="gap-1.5">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Menghubungkan...
        </Badge>
      );
    case "printing":
      return (
        <Badge variant="default" className="gap-1.5">
          <Printer className="h-3.5 w-3.5 animate-pulse" />
          Mencetak...
        </Badge>
      );
    case "print_failed":
      return (
        <Badge variant="destructive" className="gap-1.5">
          <AlertCircle className="h-3.5 w-3.5" />
          Gagal Mencetak
        </Badge>
      );
    case "not_connected":
    default:
      return (
        <Badge variant="secondary" className="gap-1.5">
          <BluetoothOff className="h-3.5 w-3.5" />
          Belum Terhubung
        </Badge>
      );
  }
}

export function BluetoothIconSmall() {
  return <Bluetooth className="h-4 w-4" />;
}

