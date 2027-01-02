import { describe, expect, it } from "vitest";
import {
  duplicateSourceTexts,
  lookupTranslation,
  translatePageTexts,
  unusedTranslationEntries,
  type TranslationDictionary,
} from "./translation-dictionary";

const dictionary: TranslationDictionary = {
  language: "en",
  entries: [
    { sourceText: "<1>会社概要</1>", translation: "<1>About us</1>" },
    { sourceText: "お問い合わせ", translation: "Contact" },
    { sourceText: "廃止された文", translation: "Retired sentence" },
  ],
};

describe("lookupTranslation", () => {
  it.each([
    { sourceText: "お問い合わせ", expected: "Contact" },
    { sourceText: "<1>会社概要</1>", expected: "<1>About us</1>" },
    { sourceText: "存在しない文", expected: null },
  ])("returns $expected for $sourceText", ({ sourceText, expected }) => {
    expect(lookupTranslation(dictionary, sourceText)).toBe(expected);
  });
});

describe("translatePageTexts", () => {
  it("returns every translation in source order when all texts are present", () => {
    expect(
      translatePageTexts(dictionary, ["お問い合わせ", "<1>会社概要</1>"]),
    ).toEqual({
      outcome: "complete",
      translations: ["Contact", "<1>About us</1>"],
    });
  });

  it("returns the missing source texts once each, in first-seen order", () => {
    expect(
      translatePageTexts(dictionary, [
        "新しい文",
        "お問い合わせ",
        "新しい文",
        "別の新しい文",
      ]),
    ).toEqual({
      outcome: "incomplete",
      missingSourceTexts: ["新しい文", "別の新しい文"],
    });
  });

  it("is complete for a page with no texts", () => {
    expect(translatePageTexts(dictionary, [])).toEqual({
      outcome: "complete",
      translations: [],
    });
  });
});

describe("unusedTranslationEntries", () => {
  it("returns the entries whose source text no page uses", () => {
    expect(
      unusedTranslationEntries(dictionary, ["お問い合わせ", "<1>会社概要</1>"]),
    ).toEqual([
      { sourceText: "廃止された文", translation: "Retired sentence" },
    ]);
  });

  it("returns nothing when every entry is used", () => {
    expect(
      unusedTranslationEntries(dictionary, [
        "お問い合わせ",
        "<1>会社概要</1>",
        "廃止された文",
      ]),
    ).toEqual([]);
  });
});

describe("duplicateSourceTexts", () => {
  it("returns each source text that appears more than once, once", () => {
    expect(
      duplicateSourceTexts([
        { sourceText: "A", translation: "1" },
        { sourceText: "B", translation: "2" },
        { sourceText: "A", translation: "3" },
        { sourceText: "A", translation: "4" },
      ]),
    ).toEqual(["A"]);
  });

  it("returns nothing when every source text is unique", () => {
    expect(
      duplicateSourceTexts([
        { sourceText: "A", translation: "1" },
        { sourceText: "B", translation: "2" },
      ]),
    ).toEqual([]);
  });
});
