import { describe, expect, it } from "vitest";
import {
  assertUminoReplySettingsComplete,
  uminoReplyPublishedCommittedValue,
  uminoReplyPublishedEnabled,
  uminoReplySettings,
  uminoReplySettingsMissingFields,
} from "./umino-reply-flag.mjs";

const completeSettings = {
  plan: {
    name: "プラン",
    monthlyPriceTaxIncluded: "1",
    includedCallVolume: "1",
    overageCharge: "1",
  },
  applicationUrl: "https://example.com/apply",
  termsUrl: "https://example.com/terms",
  privacyPolicyUrl: "https://example.com/privacy",
  commercialTransactionsUrl: "https://example.com/tokushoho",
};

describe("uminoReplyPublishedEnabled", () => {
  it.each([
    { name: "no override uses the committed value", override: undefined },
    { name: "an empty override uses the committed value", override: "" },
  ])("$name", ({ override }) => {
    expect(uminoReplyPublishedEnabled(override)).toBe(
      uminoReplyPublishedCommittedValue,
    );
  });

  it("is committed as unpublished", () => {
    expect(uminoReplyPublishedCommittedValue).toBe(false);
    expect(uminoReplyPublishedEnabled(undefined)).toBe(false);
  });

  it("turns on only with override 1", () => {
    expect(uminoReplyPublishedEnabled("1")).toBe(true);
    expect(uminoReplyPublishedEnabled("0")).toBe(false);
    expect(uminoReplyPublishedEnabled("true")).toBe(false);
  });
});

describe("umino-reply settings completeness", () => {
  it("lists every empty field of the committed settings", () => {
    expect(uminoReplySettingsMissingFields(uminoReplySettings)).toEqual([
      "plan.name",
      "plan.monthlyPriceTaxIncluded",
      "plan.includedCallVolume",
      "plan.overageCharge",
      "applicationUrl",
      "termsUrl",
      "privacyPolicyUrl",
      "commercialTransactionsUrl",
    ]);
  });

  it("passes when every field is filled", () => {
    expect(uminoReplySettingsMissingFields(completeSettings)).toEqual([]);
    expect(() =>
      assertUminoReplySettingsComplete(completeSettings),
    ).not.toThrow();
  });

  it("fails when one field is blank or whitespace", () => {
    const blank = { ...completeSettings, termsUrl: "   " };
    expect(uminoReplySettingsMissingFields(blank)).toEqual(["termsUrl"]);
    expect(() => assertUminoReplySettingsComplete(blank)).toThrow(/termsUrl/);
  });
});
