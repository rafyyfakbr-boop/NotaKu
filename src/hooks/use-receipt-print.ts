"use client";

import * as React from "react";
import { useReactToPrint } from "react-to-print";
import { buildReceiptPageStyle } from "@/lib/receipt-print";
import type { PaperSize } from "@/types";

interface UseReceiptPrintOptions {
  paperSize: PaperSize;
  documentTitle: string;
}

const PRINT_PREPARATION_DELAY_MS = 240;
const PRINT_SAFETY_TIMEOUT_MS = 12000;

export function useReceiptPrint({ paperSize, documentTitle }: UseReceiptPrintOptions) {
  const contentRef = React.useRef<HTMLDivElement>(null);
  const [isPrinting, setIsPrinting] = React.useState(false);
  const safetyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearSafetyTimer = React.useCallback(() => {
    if (safetyTimerRef.current !== null) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const stopLoading = React.useCallback(() => {
    clearSafetyTimer();
    setIsPrinting(false);
  }, [clearSafetyTimer]);

  React.useEffect(() => {
    return () => clearSafetyTimer();
  }, [clearSafetyTimer]);

  const pageStyle = React.useMemo(
    () => buildReceiptPageStyle(paperSize),
    [paperSize]
  );

  const triggerReactToPrint = useReactToPrint({
    contentRef,
    documentTitle,
    pageStyle,
    onBeforePrint: async () => {
      // Beri waktu 1 frame + jeda singkat agar animasi loading terlihat sebelum dialog print browser muncul
      await new Promise<void>((resolve) => {
        setTimeout(resolve, PRINT_PREPARATION_DELAY_MS);
      });
    },
    onAfterPrint: () => {
      stopLoading();
    },
    onPrintError: () => {
      stopLoading();
    },
  });

  const handlePrint = React.useCallback(() => {
    if (isPrinting) return;
    setIsPrinting(true);
    clearSafetyTimer();
    safetyTimerRef.current = setTimeout(() => {
      setIsPrinting(false);
    }, PRINT_SAFETY_TIMEOUT_MS);

    triggerReactToPrint();
  }, [isPrinting, clearSafetyTimer, triggerReactToPrint]);

  return {
    contentRef,
    handlePrint,
    isPrinting,
  };
}
