import { describe, expect, it } from "vitest";
import {
  base64ToUint8Array,
  DC2,
  ESC,
  EscPosBuilder,
  GS,
  LF,
  sanitizeEscPosText,
  uint8ArrayToBase64,
} from "@/services/printer/printer.escpos";

describe("ESC/POS Encoder & Base64 Utilities", () => {
  it("menghasilkan byte perintah init, align, bold, text size, feed, dan cut sesuai spesifikasi ESC/POS", () => {
    const payload = new EscPosBuilder()
      .initialize()
      .setAlign("center")
      .setBold(true)
      .setTextSize("double_height")
      .line("NotaKu")
      .setTextSize("normal")
      .setBold(false)
      .feed(3)
      .cut()
      .build();

    // ESC @ (init)
    expect(payload[0]).toBe(ESC);
    expect(payload[1]).toBe(0x40);
    // ESC a 1 (center)
    expect(payload[2]).toBe(ESC);
    expect(payload[3]).toBe(0x61);
    expect(payload[4]).toBe(0x01);
    // ESC E 1 (bold on)
    expect(payload[5]).toBe(ESC);
    expect(payload[6]).toBe(0x45);
    expect(payload[7]).toBe(0x01);
    // GS ! 1 (double height)
    expect(payload[8]).toBe(GS);
    expect(payload[9]).toBe(0x21);
    expect(payload[10]).toBe(0x01);

    // Diakhiri perintah auto-cut GS V 66 0
    const tail = Array.from(payload.slice(-4));
    expect(tail).toEqual([GS, 0x56, 0x42, 0x00]);
  });

  it("mengirim perintah density hanya ketika bukan normal", () => {
    const normalBytes = new EscPosBuilder().setDensity("normal").build();
    expect(normalBytes.length).toBe(0);

    const darkBytes = new EscPosBuilder().setDensity("dark").build();
    expect(Array.from(darkBytes)).toEqual([DC2, 0x23, 0x1e]);
  });

  it("menghasilkan header raster bitmap GS v 0 yang valid", () => {
    const bitmap = new Uint8Array([0xff, 0x00, 0xaa, 0x55]);
    const payload = new EscPosBuilder().rasterBitmap(2, 2, bitmap).build();

    expect(Array.from(payload.slice(0, 8))).toEqual([
      GS,
      0x76,
      0x30,
      0x00,
      0x02,
      0x00,
      0x02,
      0x00,
    ]);
    expect(Array.from(payload.slice(8))).toEqual([0xff, 0x00, 0xaa, 0x55]);
  });

  it("mensanitasi karakter non-ASCII menjadi ASCII aman", () => {
    expect(sanitizeEscPosText("2 Pcs × Rp125.000 — “Promo”")).toBe(
      '2 Pcs x Rp125.000 - "Promo"'
    );
  });

  it("mengonversi Uint8Array ke Base64 dan kembali tanpa kehilangan byte", () => {
    const original = new Uint8Array([ESC, 0x40, GS, 0x21, 0x11, 0x4e, 0x4b, LF, 0xff, 0x00]);
    const encoded = uint8ArrayToBase64(original);
    const decoded = base64ToUint8Array(encoded);
    expect(Array.from(decoded)).toEqual(Array.from(original));
  });
});

