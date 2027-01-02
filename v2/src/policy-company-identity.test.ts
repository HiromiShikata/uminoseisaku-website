import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import {
  COMPANY_CAPITAL,
  COMPANY_FISCAL_YEAR_END,
  COMPANY_HEAD_OFFICE_ADDRESS,
  COMPANY_NAME_JA,
  COMPANY_PHONE_DISPLAY,
  COMPANY_REPRESENTATIVE,
} from "./company-identity";

const policyDirectory = resolve(process.cwd(), "../docs/md");
const withoutSpaces = (text: string) => text.replace(/\s+/g, "");
const readPolicy = async (fileName: string) =>
  withoutSpaces(await readFile(resolve(policyDirectory, fileName), "utf8"));

describe("policy Markdown company information", () => {
  test("the privacy policy states the registered name, address, representative and phone", async () => {
    const text = await readPolicy("privacypolicy.md");
    expect(text).toContain(withoutSpaces(COMPANY_NAME_JA));
    expect(text).toContain("東京都港区南青山二丁目2番15号WIN青山531");
    expect(text).toContain(withoutSpaces(COMPANY_REPRESENTATIVE));
    expect(text).toContain(COMPANY_PHONE_DISPLAY);
  });

  test("the corporate advisory privacy policy states the registered address", async () => {
    const text = await readPolicy("privacypolicy-corporate-advisory.md");
    expect(text).toContain(withoutSpaces(COMPANY_NAME_JA));
    expect(text).toContain("東京都港区南青山二丁目2番15号WIN青山531");
  });

  test("the policy Markdown files do not carry the removed or wrong company values", async () => {
    for (const fileName of [
      "privacypolicy.md",
      "privacypolicy-corporate-advisory.md",
      "termsofservice.md",
    ]) {
      const text = await readPolicy(fileName);
      expect(text).not.toContain("六本木");
    }
  });

  test("the shared company identity values are the registered ones", () => {
    expect(COMPANY_HEAD_OFFICE_ADDRESS).toBe(
      "東京都港区南青山2-2-15 WIN青山531",
    );
    expect(COMPANY_CAPITAL).toBe("100万円");
    expect(COMPANY_FISCAL_YEAR_END).toBe("10月");
  });
});
