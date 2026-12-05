"use client";

import * as React from "react";
import { useReactToPrint } from "react-to-print";
import type { PaperSize } from "@/types";

export function buildReceiptPageStyle(paperSize: PaperSize): string {
  if (paperSize === "58mm") {
    return `
      @page {
        size: 58mm auto;
        margin: 0mm;
      }
      @media print {
        html, body {
          width: 58mm;
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
        }
      }
    `;
  }

  if (paperSize === "A4") {
    return `
      @page {
        size: A4 portrait;
        margin: 10mm;
      }
      @media print {
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
        }
      }
    `;
  }

  // Default: 80mm thermal roll
  return `
    @page {
      size: 80mm auto;
      margin: 0mm;
    }
    @media print {
      html, body {
        width: 80mm;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
      }
    }
  `;
}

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

