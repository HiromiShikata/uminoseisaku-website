import { hmacSha256Bytes } from "./hmac.ts";

const base32Alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const issuedAtDigits = 8;
const serialDigits = 3;
const tagDigits = 8;
const tagByteCount = 5;

export const ticketCodeLength = issuedAtDigits + serialDigits + tagDigits;
export const maxTicketSerial = 32 ** serialDigits - 1;

export type VerifiedTicketCode = {
  ticketCode: string;
  issuedAtEpochSeconds: number;
  serial: number;
};

const encodeFixedBase32 = (value: number, digits: number): string => {
  let rest = value;
  let text = "";
  for (let index = 0; index < digits; index++) {
    text = base32Alphabet[rest % 32] + text;
    rest = Math.floor(rest / 32);
  }
  if (rest !== 0) {
    throw new RangeError(`value ${value} does not fit in ${digits} base32 digits`);
  }
  return text;
};

const decodeBase32 = (text: string): number =>
  [...text].reduce((total, character) => total * 32 + base32Alphabet.indexOf(character), 0);

const computeTagText = async (body: string, signingKey: string): Promise<string> => {
  const mac = await hmacSha256Bytes(signingKey, body);
  const tagValue = mac
    .slice(0, tagByteCount)
    .reduce((total, byte) => total * 256 + byte, 0);
  return encodeFixedBase32(tagValue, tagDigits);
};

export const issueTicketCode = async (input: {
  issuedAtEpochSeconds: number;
  serial: number;
  signingKey: string;
}): Promise<string> => {
  if (input.serial < 0 || input.serial > maxTicketSerial) {
    throw new RangeError(`serial ${input.serial} is out of range`);
  }
  const issuedText = encodeFixedBase32(input.issuedAtEpochSeconds, issuedAtDigits);
  const serialText = encodeFixedBase32(input.serial, serialDigits);
  const tagText = await computeTagText(issuedText + serialText, input.signingKey);
  return issuedText + serialText + tagText;
};

export const normalizeTicketText = (text: string): string =>
  text.trim().toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1");

export const verifyTicketCode = async (
  text: string,
  signingKey: string,
): Promise<VerifiedTicketCode | null> => {
  const ticketCode = normalizeTicketText(text);
  if (ticketCode.length !== ticketCodeLength) return null;
  if (![...ticketCode].every((character) => base32Alphabet.includes(character))) {
    return null;
  }
  const issuedText = ticketCode.slice(0, issuedAtDigits);
  const serialText = ticketCode.slice(issuedAtDigits, issuedAtDigits + serialDigits);
  const tagText = ticketCode.slice(issuedAtDigits + serialDigits);
  const expectedTag = await computeTagText(issuedText + serialText, signingKey);
  if (expectedTag !== tagText) return null;
  return {
    ticketCode,
    issuedAtEpochSeconds: decodeBase32(issuedText),
    serial: decodeBase32(serialText),
  };
};
