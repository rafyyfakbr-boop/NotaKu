"use client";

import { Bluetooth, Printer } from "lucide-react";

interface PrintLoadingOverlayProps {
  visible: boolean;
  mode: "browser" | "bluetooth";
  title: string;
  description: string;
}

export function PrintLoadingOverlay({
  visible,
  mode,
  title,
  description,
}: PrintLoadingOverlayProps) {
  if (!visible) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
    >
      <div className="w-full max-w-xs rounded-xl border border-border bg-surface p-6 text-center shadow-lg">
        {/* Ilustrasi printer + animasi kertas struk keluar */}
        <div className="mx-auto mb-4 flex h-14 w-14 flex-col items-center justify-center rounded-xl bg-accent text-primary">
          <div className="animate-notaku-receipt-feed">
            {mode === "bluetooth" ? (
              <Bluetooth className="h-7 w-7" />
            ) : (
              <Printer className="h-7 w-7" />
            )}
          </div>
        </div>

        <p className="text-base font-semibold text-dark">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>

        {/* Progress bar gerak halus */}
        <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
          <div className="animate-notaku-print-bar h-full w-2/5 rounded-full bg-primary" />
        </div>
      </div>
    </div>
  );
}

