import { encode } from "fast-png";
import qrcode from "qrcode";

const moduleScale = 8;
const quietZoneModules = 4;

export function renderQrPng(text: string): Uint8Array {
  const qr = qrcode.create(text, { errorCorrectionLevel: "L" });
  const moduleCount = qr.modules.size;
  const sizePixels = (moduleCount + quietZoneModules * 2) * moduleScale;
  const data = new Uint8Array(sizePixels * sizePixels * 4).fill(255);
  for (let row = 0; row < moduleCount; row++) {
    for (let column = 0; column < moduleCount; column++) {
      if (!qr.modules.get(row, column)) continue;
      for (let y = 0; y < moduleScale; y++) {
        for (let x = 0; x < moduleScale; x++) {
          const pixelX = (column + quietZoneModules) * moduleScale + x;
          const pixelY = (row + quietZoneModules) * moduleScale + y;
          const offset = (pixelY * sizePixels + pixelX) * 4;
          data[offset] = 0;
          data[offset + 1] = 0;
          data[offset + 2] = 0;
        }
      }
    }
  }
  return encode({ width: sizePixels, height: sizePixels, data });
}
