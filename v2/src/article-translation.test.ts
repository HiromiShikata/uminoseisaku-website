import { describe, expect, it } from "vitest";
import {
  assertArticleTranslations,
  publicTranslationPartner,
  translationPartnerOf,
} from "./article-translation";

type Entry = {
  id: string;
  data: { lang?: "ja" | "en"; translationOf?: string; publishDate: string };
};

const article = (
  id: string,
  data: Partial<Entry["data"]> = {},
): Entry => ({
  id,
  data: { publishDate: "2026-01-02", ...data },
});

describe("assertArticleTranslations", () => {
  it.each([
    {
      name: "a missing target",
      entries: [article("ja", { translationOf: "missing" })],
    },
    {
      name: "a same-language target",
      entries: [
        article("ja", { translationOf: "other" }),
        article("other", { lang: "ja" }),
      ],
    },
    {
      name: "a self target",
      entries: [article("ja", { translationOf: "ja" })],
    },
    {
      name: "a target referenced more than once",
      entries: [
        article("ja-a", { translationOf: "en" }),
        article("ja-b", { translationOf: "en" }),
        article("en", { lang: "en" }),
      ],
    },
    {
      name: "an article that is both a target and a translator",
      entries: [
        article("ja", { translationOf: "en" }),
        article("en", { lang: "en", translationOf: "other-ja" }),
        article("other-ja"),
      ],
    },
  ])("throws for $name", ({ entries }) => {
    expect(() => assertArticleTranslations(entries)).toThrow(Error);
  });

  it("accepts a valid pair", () => {
    expect(() =>
      assertArticleTranslations([
        article("ja", { translationOf: "en" }),
        article("en", { lang: "en" }),
      ]),
    ).not.toThrow();
  });
});

describe("translationPartnerOf", () => {
  const entries = [
    article("ja", { translationOf: "en" }),
    article("en", { lang: "en" }),
    article("unpaired"),
  ];

  it.each([
    { id: "ja", expected: "en" },
    { id: "en", expected: "ja" },
    { id: "unpaired", expected: undefined },
  ])("finds the partner for $id", ({ id, expected }) => {
    expect(translationPartnerOf(entries, id)?.id).toBe(expected);
  });
});

describe("publicTranslationPartner", () => {
  it.each([
    { partnerDate: "2026-01-02", expected: "en" },
    { partnerDate: "2027-01-02", expected: undefined },
  ])("returns a partner only when both articles are public", ({ partnerDate, expected }) => {
    const entries = [
      article("ja", { translationOf: "en", publishDate: "2026-01-02" }),
      article("en", { lang: "en", publishDate: partnerDate }),
    ];
    expect(
      publicTranslationPartner(entries, "ja", new Date("2026-01-01T15:00:00.000Z"))?.id,
    ).toBe(expected);
  });
});
