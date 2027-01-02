import { decode, encode } from "fast-png";
import qrcode from "qrcode";

const glyphs: Record<string, string[]> = {
  "0": ["111", "101", "101", "101", "111"], "1": ["010", "110", "010", "010", "111"], "2": ["111", "001", "111", "100", "111"], "3": ["111", "001", "111", "001", "111"], "4": ["101", "101", "111", "001", "001"], "5": ["111", "100", "111", "001", "111"], "6": ["111", "100", "111", "101", "111"], "7": ["111", "001", "010", "010", "010"], "8": ["111", "101", "111", "101", "111"], "9": ["111", "101", "111", "001", "111"], ":": ["0", "1", "0", "1", "0"], "~": ["000", "010", "101", "000", "000"]
};

// The template carries the fixed 「まで」 glyphs; the expiry time is drawn right-aligned to ticketTimeRightEdge so it reads "12:54まで".
const ticketTimeTop = 196;
const ticketTimeRightEdge = 216;
const ticketTimeScale = 6;

export function renderTicketLabelPng(input: { templatePng: Uint8Array; bookingUrl: string; expiresAtEpochSeconds: number }): Uint8Array {
  const template = decode(input.templatePng);
  if (template.width !== 384) throw new RangeError("ticket label template must be 384 pixels wide");
  const channels = template.data.length / (template.width * template.height);
  const data = new Uint8Array(template.data.length);
  for (let index = 0; index < data.length; index += channels) {
    const value = template.data[index] < 128 ? 0 : 255;
    for (let channel = 0; channel < channels; channel++) data[index + channel] = channel === 3 && channels === 4 ? 255 : value;
  }
  const qr = qrcode.create(input.bookingUrl, { errorCorrectionLevel: "L" });
  const moduleCount = qr.modules.size;
  const scale = Math.max(1, Math.floor(Math.min(220, template.height - 50) / (moduleCount + 8)));
  const qrPixels = (moduleCount + 8) * scale;
  const qrLeft = Math.floor((template.width - qrPixels) / 2);
  const qrTop = 8;
  const setBlack = (x: number, y: number): void => {
    if (x < 0 || y < 0 || x >= template.width || y >= template.height) return;
    const offset = (y * template.width + x) * channels;
    for (let channel = 0; channel < channels; channel++) data[offset + channel] = channel === 3 && channels === 4 ? 255 : 0;
  };
  for (let row = 0; row < moduleCount; row++) for (let column = 0; column < moduleCount; column++) if (qr.modules.get(row, column)) for (let y = 0; y < scale; y++) for (let x = 0; x < scale; x++) setBlack(qrLeft + (column + 4) * scale + x, qrTop + (row + 4) * scale + y);
  const jst = new Date((input.expiresAtEpochSeconds + 9 * 60 * 60) * 1000);
  const text = `${String(jst.getUTCHours()).padStart(2, "0")}:${String(jst.getUTCMinutes()).padStart(2, "0")}`;
  const textScale = ticketTimeScale;
  const textWidth = [...text].reduce((total, character) => total + (glyphs[character]?.[0].length ?? 0) * textScale + textScale, -textScale);
  let textLeft = ticketTimeRightEdge - textWidth;
  for (const character of text) {
    const glyph = glyphs[character];
    if (glyph === undefined) continue;
    for (let row = 0; row < glyph.length; row++) for (let column = 0; column < glyph[row].length; column++) if (glyph[row][column] === "1") for (let y = 0; y < textScale; y++) for (let x = 0; x < textScale; x++) setBlack(textLeft + column * textScale + x, ticketTimeTop + row * textScale + y);
    textLeft += glyph[0].length * textScale + textScale;
  }
  return encode({ width: template.width, height: template.height, data });
}
