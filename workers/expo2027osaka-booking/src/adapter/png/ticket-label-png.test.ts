import { decode } from "fast-png";
import jsQR from "jsqr";
import { describe, expect, it } from "vitest";
import { issueTicketCode } from "../../domain/ticket-code.ts";
import { createTestDependencies, fixedNowEpochMilliseconds } from "../../test-support/booking-fixture.ts";
import { renderTicketLabelPng } from "./ticket-label-png.ts";

const bookingUrl = "https://uminoseisaku.com/expo2027osaka/book/?ticket=";

const rgba = (data: Uint8Array | Uint8ClampedArray | Uint16Array, channels: number): Uint8ClampedArray => {
  const output = new Uint8ClampedArray((data.length / channels) * 4);
  for (let index = 0, pixel = 0; index < data.length; index += channels, pixel += 4) {
    output[pixel] = data[index];
    output[pixel + 1] = data[index + Math.min(1, channels - 1)];
    output[pixel + 2] = data[index + Math.min(2, channels - 1)];
    output[pixel + 3] = channels === 4 ? data[index + 3] : 255;
  }
  return output;
};

describe("renderTicketLabelPng", () => {
  it("keeps the template height, renders a 384-pixel-wide monochrome PNG, and encodes the booking URL in its QR", async () => {
    const { deps } = createTestDependencies();
    const code = await issueTicketCode({ issuedAtEpochSeconds: Math.floor(fixedNowEpochMilliseconds / 1000), serial: 1, signingKey: deps.ticketSigningKey });
    const image = decode(renderTicketLabelPng({ templatePng: deps.ticketLabelTemplatePng, bookingUrl: bookingUrl + code, expiresAtEpochSeconds: Math.floor(fixedNowEpochMilliseconds / 1000) + 600 }));
    expect(image.width).toBe(384);
    const template = decode(deps.ticketLabelTemplatePng);
    expect(image.height).toBe(template.height);
    const channels = image.data.length / (image.width * image.height);
    expect([...image.data].every((value, index) => index % channels === 0 ? value === 0 || value === 255 : value === 0 || value === 255)).toBe(true);
    expect(jsQR(rgba(image.data, channels), image.width, image.height)?.data).toBe(bookingUrl + code);
  });

  it("draws the expiry time only in the band left of the pre-printed まで, and leaves the QR untouched", async () => {
    const { deps } = createTestDependencies();
    const code = await issueTicketCode({ issuedAtEpochSeconds: Math.floor(fixedNowEpochMilliseconds / 1000), serial: 1, signingKey: deps.ticketSigningKey });
    const render = (expiresAtEpochSeconds: number) => decode(renderTicketLabelPng({ templatePng: deps.ticketLabelTemplatePng, bookingUrl: bookingUrl + code, expiresAtEpochSeconds }));
    const twelveFiftyFour = render(Date.UTC(2027, 0, 2, 3, 54) / 1000);
    const thirteenOhFive = render(Date.UTC(2027, 0, 2, 4, 5) / 1000);
    const channels = twelveFiftyFour.data.length / (twelveFiftyFour.width * twelveFiftyFour.height);
    const differingPixels = (left: number, top: number, right: number, bottom: number): number => {
      let count = 0;
      for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) {
        const offset = (y * twelveFiftyFour.width + x) * channels;
        if (twelveFiftyFour.data[offset] !== thirteenOhFive.data[offset]) count++;
      }
      return count;
    };
    expect(differingPixels(0, 0, 384, 190)).toBe(0);
    expect(differingPixels(60, 196, 216, 226)).toBeGreaterThan(0);
    expect(differingPixels(222, 190, 384, 240)).toBe(0);
  });
});
