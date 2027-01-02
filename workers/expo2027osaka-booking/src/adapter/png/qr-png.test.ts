import { decode } from "fast-png";
import jsQR from "jsqr";
import { describe, expect, it } from "vitest";
import { renderQrPng } from "./qr-png.ts";

describe("renderQrPng", () => {
  it.each([
    { text: "https://uminoseisaku.com/expo2027osaka/book/?ticket=0123456789ABCDEFGHJKMNPQ" },
    { text: "https://uminoseisaku.com/expo2027osaka/book/?ticket=ZZZZZZZZZZZZZZZZZZZZZZZZ" },
  ])("renders a PNG whose QR decodes to the given text: $text", ({ text }) => {
    const image = decode(renderQrPng(text));
    expect(image.width).toBe(image.height);
    expect(jsQR(new Uint8ClampedArray(image.data), image.width, image.height)?.data).toBe(text);
  });
});
