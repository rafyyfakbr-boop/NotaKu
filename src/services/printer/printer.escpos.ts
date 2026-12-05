import type { PrinterDensity } from "./printer.types";

export type EscPosAlignment = "left" | "center" | "right";
export type EscPosTextSize = "normal" | "double_height" | "double_width" | "double";

export const ESC = 0x1b;
export const GS = 0x1d;
export const DC2 = 0x12;
export const LF = 0x0a;

const ALIGN_MAP: Record<EscPosAlignment, number> = {
  left: 0x00,
  center: 0x01,
  right: 0x02,
};

const TEXT_SIZE_MAP: Record<EscPosTextSize, number> = {
  normal: 0x00,
  double_height: 0x01,
  double_width: 0x10,
  double: 0x11,
};

/**
 * Menormalkan teks ke ASCII printable yang aman untuk mayoritas printer thermal ESC/POS.
 */
export function sanitizeEscPosText(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[–—]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/×/g, "x")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[^\x20-\x7E\n]/g, "?");
}

export function encodeAscii(text: string): Uint8Array {
  const safe = sanitizeEscPosText(text);
  const bytes = new Uint8Array(safe.length);
  for (let i = 0; i < safe.length; i++) {
    bytes[i] = safe.charCodeAt(i) & 0x7f;
  }
  return bytes;
}

export class EscPosBuilder {
  private readonly chunks: number[] = [];

  public raw(bytes: readonly number[] | Uint8Array): this {
    for (let i = 0; i < bytes.length; i++) {
      const value = bytes[i];
      if (value !== undefined) {
        this.chunks.push(value & 0xff);
      }
    }
    return this;
  }

  public initialize(): this {
    return this.raw([ESC, 0x40]);
  }

  public setAlign(align: EscPosAlignment): this {
    return this.raw([ESC, 0x61, ALIGN_MAP[align]]);
  }

  public setBold(enabled: boolean): this {
    return this.raw([ESC, 0x45, enabled ? 0x01 : 0x00]);
  }

  public setTextSize(size: EscPosTextSize): this {
    return this.raw([GS, 0x21, TEXT_SIZE_MAP[size]]);
  }

  /**
   * Mengatur kepadatan cetak (DC2 # n). Hanya dikirim bila pengguna memilih selain normal.
   */
  public setDensity(density: PrinterDensity): this {
    if (density === "normal") {
      return this;
    }
    // Nilai konservatif yang umum di printer thermal ESC/POS (DC2 # n)
    const densityByte = density === "light" ? 0x12 : 0x1e;
    return this.raw([DC2, 0x23, densityByte]);
  }

  public text(content: string): this {
    return this.raw(encodeAscii(content));
  }

  public line(content = ""): this {
    if (content.length > 0) {
      this.text(content);
    }
    return this.raw([LF]);
  }

  public dashedLine(columns: number): this {
    const safeWidth = Math.max(1, columns);
    return this.line("-".repeat(safeWidth));
  }

  public feed(lines = 3): this {
    const count = Math.max(0, Math.min(255, Math.floor(lines)));
    return this.raw([ESC, 0x64, count]);
  }

  public cut(): this {
    // GS V 66 0 — partial cut dengan feed (paling luas didukung auto-cutter 80mm)
    return this.raw([GS, 0x56, 0x42, 0x00]);
  }

  /**
   * Fallback raster/bitmap printing (GS v 0) untuk logo atau tata letak grafis kompleks.
   */
  public rasterBitmap(
    widthBytes: number,
    heightDots: number,
    bitmapData: Uint8Array
  ): this {
    const xL = widthBytes & 0xff;
    const xH = (widthBytes >> 8) & 0xff;
    const yL = heightDots & 0xff;
    const yH = (heightDots >> 8) & 0xff;
    return this.raw([GS, 0x76, 0x30, 0x00, xL, xH, yL, yH]).raw(bitmapData);
  }

  public build(): Uint8Array {
    return new Uint8Array(this.chunks);
  }
}

const BASE64_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  let output = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i] ?? 0;
    const b1 = bytes[i + 1];
    const b2 = bytes[i + 2];

    const triplet = (b0 << 16) | ((b1 ?? 0) << 8) | (b2 ?? 0);

    output += BASE64_ALPHABET[(triplet >> 18) & 0x3f] ?? "";
    output += BASE64_ALPHABET[(triplet >> 12) & 0x3f] ?? "";
    output += b1 === undefined ? "=" : (BASE64_ALPHABET[(triplet >> 6) & 0x3f] ?? "");
    output += b2 === undefined ? "=" : (BASE64_ALPHABET[triplet & 0x3f] ?? "");
  }
  return output;
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const cleaned = base64.replace(/[^A-Za-z0-9+/=]/g, "");
  const output: number[] = [];

  for (let i = 0; i < cleaned.length; i += 4) {
    const c0 = BASE64_ALPHABET.indexOf(cleaned[i] ?? "");
    const c1 = BASE64_ALPHABET.indexOf(cleaned[i + 1] ?? "");
    const ch2 = cleaned[i + 2] ?? "=";
    const ch3 = cleaned[i + 3] ?? "=";
    const c2 = ch2 === "=" ? 0 : BASE64_ALPHABET.indexOf(ch2);
    const c3 = ch3 === "=" ? 0 : BASE64_ALPHABET.indexOf(ch3);

    if (c0 < 0 || c1 < 0) continue;

    const triplet = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    output.push((triplet >> 16) & 0xff);
    if (ch2 !== "=") {
      output.push((triplet >> 8) & 0xff);
    }
    if (ch3 !== "=") {
      output.push(triplet & 0xff);
    }
  }

  return new Uint8Array(output);
}

