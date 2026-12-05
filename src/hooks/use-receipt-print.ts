"use client";

import * as React from "react";
import { useReactToPrint } from "react-to-print";
import { buildReceiptPageStyle } from "@/lib/receipt-print";
import type { PaperSize } from "@/types";

interface UseReceiptPrintOptions {
  paperSize: PaperSize;
  documentTitle: string;
}

export function useReceiptPrint({ paperSize, documentTitle }: UseReceiptPrintOptions) {
  const contentRef = React.useRef<HTMLDivElement>(null);

  const pageStyle = React.useMemo(
    () => buildReceiptPageStyle(paperSize),
    [paperSize]
  );

  const handlePrint = useReactToPrint({
    contentRef,
    documentTitle,
    pageStyle,
  });

  return {
    contentRef,
    handlePrint,
  };
}
