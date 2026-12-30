import { hmacSha256Hex } from "./hmac.ts";

export type BenefitStatus = "open" | "expired" | "full" | "used" | "invalid";

export const benefitStatusFor = (input: {
  ticketUsed: boolean;
  ageSeconds: number;
  benefitWindowSeconds: number;
  benefitSeatsTaken: number;
  benefitLimit: number;
}): BenefitStatus => {
  if (input.ticketUsed) return "used";
  if (input.ageSeconds > input.benefitWindowSeconds) return "expired";
  if (input.benefitSeatsTaken >= input.benefitLimit) return "full";
  return "open";
};

const publicMailDomains = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.co.jp",
  "yahoo.com",
  "ezweb.ne.jp",
  "docomo.ne.jp",
  "softbank.ne.jp",
  "outlook.com",
  "outlook.jp",
  "hotmail.com",
  "hotmail.co.jp",
  "live.com",
  "icloud.com",
  "me.com",
  "nifty.com",
  "biglobe.ne.jp",
  "ocn.ne.jp",
  "au.com",
  "so-net.ne.jp",
  "dion.ne.jp",
  "mac.com",
  "proton.me",
  "protonmail.com",
]);

export const normalizeCompanyName = (companyName: string): string =>
  companyName
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/株式会社|有限会社|合同会社|\(株\)|\(有\)/g, "");

export const companyEmailDomain = (email: string): string | null => {
  const domain = email.slice(email.lastIndexOf("@") + 1).toLowerCase();
  return publicMailDomains.has(domain) ? null : domain;
};

export const benefitDuplicateKeyHashes = async (
  input: { companyName: string; email: string },
  signingKey: string,
): Promise<string[]> => {
  const keys = [
    `company:${normalizeCompanyName(input.companyName)}`,
  ];
  const domain = companyEmailDomain(input.email);
  if (domain !== null) keys.push(`domain:${domain}`);
  return Promise.all(keys.map((key) => hmacSha256Hex(signingKey, key)));
};
