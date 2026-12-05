import { format } from "date-fns";
import { formatQuantity, formatReceiptAmount } from "@/lib/money";
import {
  PAYMENT_METHOD_LABELS,
  type StoreSettingsDTO,
  type TransactionDTO,
} from "@/types";
import { EscPosBuilder, sanitizeEscPosText } from "./printer.escpos";
import {
  PAPER_WIDTH_COLUMNS,
  type PrintReceiptOptions,
  type ThermalPaperWidth,
} from "./printer.types";

export function getColumnsForPaperWidth(paperWidth: ThermalPaperWidth): number {
  return PAPER_WIDTH_COLUMNS[paperWidth];
}

/**
 * Word-wrapping teks panjang agar tidak terpotong pada lebar kertas 58 mm (32 col) maupun 80 mm (48 col).
 */
export function wrapThermalText(text: string, maxWidth: number): string[] {
  const safeWidth = Math.max(8, maxWidth);
  const clean = sanitizeEscPosText(text);
  const paragraphs = clean.split("\n");
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    const trimmed = paragraph.trim();
    if (!trimmed) {
      continue;
    }

    const words = trimmed.split(/\s+/);
    let currentLine = "";

    for (const word of words) {
      if (word.length > safeWidth) {
        if (currentLine) {
          lines.push(currentLine);
          currentLine = "";
        }
        // Pecah kata yang melebihi lebar kertas tanpa membuang satu huruf pun
        for (let offset = 0; offset < word.length; offset += safeWidth) {
          const slice = word.slice(offset, offset + safeWidth);
          if (slice.length === safeWidth) {
            lines.push(slice);
          } else {
            currentLine = slice;
          }
        }
        continue;
      }

      if (!currentLine) {
        currentLine = word;
      } else if (currentLine.length + 1 + word.length <= safeWidth) {
        currentLine = `${currentLine} ${word}`;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines;
}

/**
 * Menata pasangan teks kiri dan kanan dalam lebar kolom tetap.
 * Jika panjang melebihi lebar kertas, teks kiri di-wrap dan nilai kanan diratakan di baris baru.
 */
export function formatLeftRightLines(
  leftText: string,
  rightText: string,
  width: number
): string[] {
  const safeLeft = sanitizeEscPosText(leftText);
  const safeRight = sanitizeEscPosText(rightText).trim();

  if (safeLeft.length + 1 + safeRight.length <= width) {
    const spaces = width - safeLeft.length - safeRight.length;
    return [`${safeLeft}${" ".repeat(spaces)}${safeRight}`];
  }

  const wrappedLeft = wrapThermalText(safeLeft, width);
  const rightPadding = Math.max(0, width - safeRight.length);
  return [...wrappedLeft, `${" ".repeat(rightPadding)}${safeRight}`];
}

function formatReceiptDateOnly(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return format(parsed, "dd/MM/yyyy");
}

/**
 * Menghasilkan representasi baris teks (tanpa control byte) untuk audit & unit test layout 58mm/80mm.
 */
export function formatReceiptPreviewLines(
  transaction: TransactionDTO,
  storeSettings: StoreSettingsDTO,
  paperWidth: ThermalPaperWidth = "80mm"
): string[] {
  const width = getColumnsForPaperWidth(paperWidth);
  const divider = "-".repeat(width);
  const lines: string[] = [];

  lines.push(...wrapThermalText(storeSettings.storeName, width));
  if (storeSettings.address?.trim()) {
    lines.push(...wrapThermalText(storeSettings.address, width));
  }
  if (storeSettings.phone?.trim()) {
    lines.push(...wrapThermalText(`Telp: ${storeSettings.phone}`, width));
  }

  if (storeSettings.bankAccountNumber?.trim()) {
    const bankLabel = storeSettings.bankName?.trim() || "BCA";
    lines.push(
      ...wrapThermalText(
        `${bankLabel} : ${storeSettings.bankAccountNumber.trim()}`,
        width
      )
    );
    if (storeSettings.bankAccountHolder?.trim()) {
      lines.push(
        ...wrapThermalText(`A/N ${storeSettings.bankAccountHolder.trim()}`, width)
      );
    }
  }

  if (storeSettings.digitalPaymentNumber?.trim()) {
    const digitalLabel = storeSettings.digitalPaymentName?.trim() || "Dana";
    lines.push(
      ...wrapThermalText(
        `${digitalLabel} : ${storeSettings.digitalPaymentNumber.trim()}`,
        width
      )
    );
    if (storeSettings.digitalPaymentHolder?.trim()) {
      lines.push(
        ...wrapThermalText(
          `A/N ${storeSettings.digitalPaymentHolder.trim()}`,
          width
        )
      );
    }
  }

  if (transaction.status === "CANCELLED") {
    lines.push("*** TRANSAKSI DIBATALKAN ***");
  }

  lines.push(
    ...formatLeftRightLines(
      formatReceiptDateOnly(transaction.transactionDate),
      transaction.invoiceNumber,
      width
    )
  );
  lines.push(divider);

  const hasCustomer = Boolean(
    transaction.customerName?.trim() || transaction.customerAddress?.trim()
  );
  if (hasCustomer) {
    if (transaction.customerName?.trim()) {
      lines.push(...wrapThermalText(transaction.customerName, width));
    }
    if (transaction.customerAddress?.trim()) {
      lines.push(...wrapThermalText(transaction.customerAddress, width));
    }
    lines.push(divider);
  }

  for (const item of transaction.items) {
    lines.push(...wrapThermalText(item.itemName, width));
    const detailLeft = ` ${formatQuantity(item.quantity)} ${item.unit} @ ${formatReceiptAmount(item.unitPrice)}`;
    const detailRight = formatReceiptAmount(item.subtotal);
    lines.push(...formatLeftRightLines(detailLeft, detailRight, width));
  }

  lines.push(divider);
  lines.push(`Tot Qty ${formatQuantity(transaction.totalQuantity)}`);

  if (transaction.discount > 0 || transaction.tax > 0) {
    lines.push(
      ...formatLeftRightLines("Subtotal", formatReceiptAmount(transaction.subtotal), width)
    );
    if (transaction.discount > 0) {
      lines.push(
        ...formatLeftRightLines("Diskon", `-${formatReceiptAmount(transaction.discount)}`, width)
      );
    }
    if (transaction.tax > 0) {
      lines.push(
        ...formatLeftRightLines("Pajak", formatReceiptAmount(transaction.tax), width)
      );
    }
  }

  lines.push(
    ...formatLeftRightLines("TOTAL", formatReceiptAmount(transaction.total), width)
  );
  lines.push(
    ...formatLeftRightLines("BAYAR", PAYMENT_METHOD_LABELS[transaction.paymentMethod], width)
  );

  if (transaction.notes?.trim()) {
    lines.push(...wrapThermalText(`Catatan: ${transaction.notes}`, width));
  }

  if (storeSettings.receiptFooter?.trim()) {
    lines.push(divider);
    lines.push(...wrapThermalText(storeSettings.receiptFooter, width));
  }

  return lines;
}

/**
 * Membangun payload byte ESC/POS lengkap untuk mencetak struk NotaKu di printer thermal Bluetooth.
 */
export function buildReceiptEscPosPayload(
  transaction: TransactionDTO,
  storeSettings: StoreSettingsDTO,
  options: PrintReceiptOptions
): Uint8Array {
  const width = getColumnsForPaperWidth(options.paperWidth);
  const builder = new EscPosBuilder();

  builder.initialize();
  if (options.density) {
    builder.setDensity(options.density);
  }

  // 1. HEADER TOKO (Center)
  builder.setAlign("center").setBold(true).setTextSize("double_height");
  for (const line of wrapThermalText(storeSettings.storeName, width)) {
    builder.line(line);
  }
  builder.setTextSize("normal").setBold(false);

  if (storeSettings.address?.trim()) {
    for (const line of wrapThermalText(storeSettings.address, width)) {
      builder.line(line);
    }
  }

  if (storeSettings.phone?.trim()) {
    for (const line of wrapThermalText(`Telp: ${storeSettings.phone}`, width)) {
      builder.line(line);
    }
  }

  if (storeSettings.bankAccountNumber?.trim()) {
    const bankLabel = storeSettings.bankName?.trim() || "BCA";
    builder.line();
    for (const line of wrapThermalText(
      `${bankLabel} : ${storeSettings.bankAccountNumber.trim()}`,
      width
    )) {
      builder.line(line);
    }
    if (storeSettings.bankAccountHolder?.trim()) {
      for (const line of wrapThermalText(
        `A/N ${storeSettings.bankAccountHolder.trim()}`,
        width
      )) {
        builder.line(line);
      }
    }
  }

  if (storeSettings.digitalPaymentNumber?.trim()) {
    const digitalLabel = storeSettings.digitalPaymentName?.trim() || "Dana";
    builder.line();
    for (const line of wrapThermalText(
      `${digitalLabel} : ${storeSettings.digitalPaymentNumber.trim()}`,
      width
    )) {
      builder.line(line);
    }
    if (storeSettings.digitalPaymentHolder?.trim()) {
      for (const line of wrapThermalText(
        `A/N ${storeSettings.digitalPaymentHolder.trim()}`,
        width
      )) {
        builder.line(line);
      }
    }
  }

  builder.line();

  // Status batal jika berlaku
  if (transaction.status === "CANCELLED") {
    builder.setAlign("center").setBold(true);
    builder.line("*** TRANSAKSI DIBATALKAN ***");
    builder.setBold(false);
  }

  // 2. TANGGAL & NOMOR NOTA
  builder.setAlign("left");
  for (const line of formatLeftRightLines(
    formatReceiptDateOnly(transaction.transactionDate),
    transaction.invoiceNumber,
    width
  )) {
    builder.line(line);
  }
  builder.dashedLine(width);

  // 3. PELANGGAN (Opsional)
  const hasCustomer = Boolean(
    transaction.customerName?.trim() || transaction.customerAddress?.trim()
  );
  if (hasCustomer) {
    if (transaction.customerName?.trim()) {
      builder.setBold(true);
      for (const line of wrapThermalText(transaction.customerName, width)) {
        builder.line(line);
      }
      builder.setBold(false);
    }
    if (transaction.customerAddress?.trim()) {
      for (const line of wrapThermalText(transaction.customerAddress, width)) {
        builder.line(line);
      }
    }
    builder.dashedLine(width);
  }

  // 4. DAFTAR BARANG (Format 2 baris persis foto referensi)
  for (const item of transaction.items) {
    for (const nameLine of wrapThermalText(item.itemName, width)) {
      builder.line(nameLine);
    }

    const detailLeft = ` ${formatQuantity(item.quantity)} ${item.unit} @ ${formatReceiptAmount(item.unitPrice)}`;
    const detailRight = formatReceiptAmount(item.subtotal);
    for (const detailLine of formatLeftRightLines(detailLeft, detailRight, width)) {
      builder.line(detailLine);
    }
  }

  builder.dashedLine(width);

  // 5. RINGKASAN STRUK
  builder.line(`Tot Qty ${formatQuantity(transaction.totalQuantity)}`);

  if (transaction.discount > 0 || transaction.tax > 0) {
    for (const line of formatLeftRightLines(
      "Subtotal",
      formatReceiptAmount(transaction.subtotal),
      width
    )) {
      builder.line(line);
    }
    if (transaction.discount > 0) {
      for (const line of formatLeftRightLines(
        "Diskon",
        `-${formatReceiptAmount(transaction.discount)}`,
        width
      )) {
        builder.line(line);
      }
    }
    if (transaction.tax > 0) {
      for (const line of formatLeftRightLines(
        "Pajak",
        formatReceiptAmount(transaction.tax),
        width
      )) {
        builder.line(line);
      }
    }
  }

  // TOTAL menonjol (Bold + Double Height)
  builder.setBold(true).setTextSize("double_height");
  for (const line of formatLeftRightLines(
    "TOTAL",
    formatReceiptAmount(transaction.total),
    width
  )) {
    builder.line(line);
  }
  builder.setTextSize("normal").setBold(false);

  // Metode pembayaran
  for (const line of formatLeftRightLines(
    "BAYAR",
    PAYMENT_METHOD_LABELS[transaction.paymentMethod],
    width
  )) {
    builder.line(line);
  }

  // Catatan
  if (transaction.notes?.trim()) {
    for (const line of wrapThermalText(`Catatan: ${transaction.notes}`, width)) {
      builder.line(line);
    }
  }

  // 6. FOOTER
  if (storeSettings.receiptFooter?.trim()) {
    builder.dashedLine(width);
    builder.setAlign("center");
    for (const line of wrapThermalText(storeSettings.receiptFooter, width)) {
      builder.line(line);
    }
  }

  builder.setAlign("left").feed(4);

  if (options.autoCut) {
    builder.cut();
  }

  return builder.build();
}

/**
 * Membangun payload ESC/POS untuk Test Print dari halaman Pengaturan Printer.
 */
export function buildTestPrintEscPosPayload(
  storeName: string,
  options: PrintReceiptOptions
): Uint8Array {
  const width = getColumnsForPaperWidth(options.paperWidth);
  const ruler = "1234567890".repeat(Math.ceil(width / 10)).slice(0, width);
  const nowLabel = format(new Date(), "dd/MM/yyyy HH:mm:ss");

  const builder = new EscPosBuilder();
  builder.initialize();
  if (options.density) {
    builder.setDensity(options.density);
  }

  builder
    .setAlign("center")
    .setBold(true)
    .setTextSize("double_height")
    .line("TEST PRINT NOTAKU")
    .setTextSize("normal")
    .setBold(false);

  for (const line of wrapThermalText(storeName || "NotaKu Store", width)) {
    builder.line(line);
  }

  builder.setAlign("left").dashedLine(width);
  for (const line of formatLeftRightLines("Kertas", `${options.paperWidth} (${width} col)`, width)) {
    builder.line(line);
  }
  for (const line of formatLeftRightLines("Densitas", options.density ?? "normal", width)) {
    builder.line(line);
  }
  for (const line of formatLeftRightLines("Auto Cut", options.autoCut ? "Aktif" : "Nonaktif", width)) {
    builder.line(line);
  }
  for (const line of formatLeftRightLines("Waktu", nowLabel, width)) {
    builder.line(line);
  }

  builder.dashedLine(width).line(ruler).dashedLine(width);
  builder.setAlign("center").line("Printer Bluetooth Siap Digunakan!");
  builder.setAlign("left").feed(4);

  if (options.autoCut) {
    builder.cut();
  }

  return builder.build();
}
