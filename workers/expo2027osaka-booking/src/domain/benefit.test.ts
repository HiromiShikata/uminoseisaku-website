import { describe, expect, it } from "vitest";
import {
  benefitDuplicateKeyHashes,
  benefitStatusFor,
  companyEmailDomain,
  normalizeCompanyName,
} from "./benefit.ts";

const base = {
  benefitWindowSeconds: 600,
  benefitLimit: 10,
};

describe("benefitStatusFor", () => {
  it.each([
    { name: "used ticket wins over everything", input: { ...base, ticketUsed: true, ageSeconds: 9999, benefitSeatsTaken: 10 }, expected: "used" },
    { name: "ten minutes exactly is still open", input: { ...base, ticketUsed: false, ageSeconds: 600, benefitSeatsTaken: 0 }, expected: "open" },
    { name: "older than ten minutes is expired", input: { ...base, ticketUsed: false, ageSeconds: 601, benefitSeatsTaken: 0 }, expected: "expired" },
    { name: "tenth seat taken is full", input: { ...base, ticketUsed: false, ageSeconds: 10, benefitSeatsTaken: 10 }, expected: "full" },
    { name: "expired beats full", input: { ...base, ticketUsed: false, ageSeconds: 700, benefitSeatsTaken: 10 }, expected: "expired" },
  ])("$name", ({ input, expected }) => {
    expect(benefitStatusFor(input)).toBe(expected);
  });
});

describe("normalizeCompanyName", () => {
  it.each([
    { input: "株式会社 テスト", expected: "テスト" },
    { input: "(株)Test Corp", expected: "testcorp" },
    { input: "ＡＢＣ 有限会社", expected: "abc" },
  ])("normalises $input", ({ input, expected }) => {
    expect(normalizeCompanyName(input)).toBe(expected);
  });
});

describe("companyEmailDomain", () => {
  it.each([
    { email: "a@example.com", expected: "example.com" },
    { email: "a@Example.COM", expected: "example.com" },
    { email: "a@gmail.com", expected: null },
  ])("maps $email to $expected", ({ email, expected }) => {
    expect(companyEmailDomain(email)).toBe(expected);
  });
});

describe("benefitDuplicateKeyHashes", () => {
  const key = "dup-key";

  it("gives the same company from a different domain the same company key", async () => {
    const first = await benefitDuplicateKeyHashes({ companyName: "株式会社A", email: "x@a.example" }, key);
    const second = await benefitDuplicateKeyHashes({ companyName: "A", email: "y@b.example" }, key);
    expect(first[0]).toBe(second[0]);
    expect(first[1]).not.toBe(second[1]);
  });

  it("omits the domain key for a public mail provider", async () => {
    const keys = await benefitDuplicateKeyHashes({ companyName: "A", email: "x@gmail.com" }, key);
    expect(keys).toHaveLength(1);
  });

  it("never exposes the company name in the key", async () => {
    const keys = await benefitDuplicateKeyHashes({ companyName: "株式会社A", email: "x@a.example" }, key);
    for (const keyHash of keys) expect(keyHash).toMatch(/^[0-9a-f]{64}$/);
  });
});
