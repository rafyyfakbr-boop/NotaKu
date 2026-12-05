import { NextRequest, NextResponse } from "next/server";
import { format } from "date-fns";
import { getTransactionsForCsvExport } from "@/services/report.service";
import { PAYMENT_METHOD_LABELS, TRANSACTION_STATUS_LABELS } from "@/types";

export const dynamic = "force-dynamic";

function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? "" : String(value);
  // Cegah formula injection saat dibuka di spreadsheet
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const dateFrom = searchParams.get("dateFrom") ?? undefined;
  const dateTo = searchParams.get("dateTo") ?? undefined;

  const transactions = await getTransactionsForCsvExport({ dateFrom, dateTo });

  const header = [
    "No Nota",
    "Tanggal",
    "Pelanggan",
    "Alamat",
    "Jumlah Jenis Item",
    "Total Qty",
    "Subtotal",
    "Diskon",
    "Pajak",
    "Total",
    "Metode Pembayaran",
    "Status",
    "Catatan",
  ];

  const rows = transactions.map((tx) => [
    tx.invoiceNumber,
    format(new Date(tx.transactionDate), "yyyy-MM-dd HH:mm"),
    tx.customerName ?? "",
    tx.customerAddress ?? "",
    tx.items.length,
    tx.totalQuantity,
    tx.subtotal,
    tx.discount,
    tx.tax,
    tx.total,
    PAYMENT_METHOD_LABELS[tx.paymentMethod],
    TRANSACTION_STATUS_LABELS[tx.status],
    tx.notes ?? "",
  ]);

  const csvLines = [
    header.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];

  // UTF-8 BOM agar Excel di Windows langsung mengenali encoding dengan benar
  const csvContent = `\uFEFF${csvLines.join("\r\n")}`;
  const filenameSuffix =
    dateFrom && dateTo
      ? `${dateFrom}_sd_${dateTo}`
      : format(new Date(), "yyyyMMdd");

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="laporan-notaku-${filenameSuffix}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

