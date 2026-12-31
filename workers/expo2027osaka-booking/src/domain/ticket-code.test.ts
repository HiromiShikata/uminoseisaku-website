import { describe, expect, it } from "vitest";
import {
  issueTicketCode,
  maxTicketSerial,
  normalizeTicketText,
  ticketCodeLength,
  verifyTicketCode,
} from "./ticket-code.ts";

const key = "ticket-test-key";

describe("issueTicketCode and verifyTicketCode", () => {
  it("round-trips the issue time and serial, and rejects tampering", async () => {
    const issued = 1789000000;
    const code = await issueTicketCode({ issuedAtEpochSeconds: issued, serial: 123, signingKey: key });
    expect(code).toHaveLength(ticketCodeLength);
    expect(await verifyTicketCode(code, key)).toEqual({
      ticketCode: code,
      issuedAtEpochSeconds: issued,
      serial: 123,
    });
    const flipped = code.slice(0, -1) + (code.endsWith("0") ? "1" : "0");
    const cases: { name: string; text: string; signingKey: string }[] = [
      { name: "tag changed", text: flipped, signingKey: key },
      { name: "other signing key", text: code, signingKey: "another-key" },
      { name: "too short", text: code.slice(1), signingKey: key },
      { name: "outside the alphabet", text: "U" + code.slice(1), signingKey: key },
      { name: "empty", text: "", signingKey: key },
    ];
    for (const testCase of cases) {
      expect(await verifyTicketCode(testCase.text, testCase.signingKey), testCase.name).toBeNull();
    }
  });

  it("accepts hand-typed look-alike characters after normalisation", async () => {
    const code = await issueTicketCode({ issuedAtEpochSeconds: 1789000000, serial: 0, signingKey: key });
    const withLookAlikes = code.replace(/0/g, "O").replace(/1/g, "l");
    expect((await verifyTicketCode(withLookAlikes, key))?.ticketCode).toBe(code);
  });

  it("rejects a serial outside the three base32 digits", async () => {
    await expect(
      issueTicketCode({ issuedAtEpochSeconds: 1, serial: maxTicketSerial + 1, signingKey: key }),
    ).rejects.toThrow(RangeError);
  });
});

describe("normalizeTicketText", () => {
  it.each([
    { input: " ab0o1il ", expected: "AB00111" },
    { input: "abc", expected: "ABC" },
  ])("normalises $input to $expected", ({ input, expected }) => {
    expect(normalizeTicketText(input)).toBe(expected);
  });
});
