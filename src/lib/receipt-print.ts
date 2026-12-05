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

