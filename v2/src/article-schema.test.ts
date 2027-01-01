import { describe, expect, it } from "vitest";
import {
  articleLanguage,
  articleSchema,
  formatArticleDate,
} from "./article-schema";

const validArticle = {
  title: "A fictional article title",
  summary: "A fictional article summary",
  publishDate: "2026-03-02",
};

const hasPath = (
  result: ReturnType<typeof articleSchema.safeParse>,
  path: string[],
) =>
  !result.success &&
  result.error.issues.some(
    (issue) => JSON.stringify(issue.path) === JSON.stringify(path),
  );

describe("articleSchema", () => {
  it("accepts a valid article frontmatter object", () => {
    expect(articleSchema.safeParse(validArticle).success).toBe(true);
  });

  it("accepts optional language and translation metadata", () => {
    expect(
      articleSchema.safeParse({
        ...validArticle,
        lang: "en",
        translationOf: "fictional-ja",
      }).success,
    ).toBe(true);
  });

  it.each([
    { field: "lang", value: "fr" },
    { field: "translationOf", value: "   " },
  ])("rejects invalid optional $field", ({ field, value }) => {
    expect(articleSchema.safeParse({ ...validArticle, [field]: value }).success).toBe(false);
  });

  it.each([
    { data: {}, expected: "ja" as const },
    { data: { lang: "ja" as const }, expected: "ja" as const },
    { data: { lang: "en" as const }, expected: "en" as const },
  ])("resolves the article language", ({ data, expected }) => {
    expect(articleLanguage(data)).toBe(expected);
  });

  it("formats English article dates without changing Japanese formatting", () => {
    expect(formatArticleDate("2027-01-02")).toBe("2027年1月2日");
    expect(formatArticleDate("2027-01-02", "ja")).toBe("2027年1月2日");
    expect(formatArticleDate("2027-01-02", "en")).toBe("January 2, 2027");
  });

  it.each([
    { field: "title", value: undefined },
    { field: "summary", value: undefined },
    { field: "publishDate", value: undefined },
    { field: "title", value: 123 },
    { field: "summary", value: 123 },
    { field: "publishDate", value: 123 },
    { field: "title", value: "   " },
    { field: "summary", value: "   " },
    { field: "publishDate", value: "2026-02-30" },
    { field: "publishDate", value: "2026/03/02" },
  ])(
    "rejects malformed $field with an issue at that path",
    ({ field, value }) => {
      const input = { ...validArticle, [field]: value };
      const result = articleSchema.safeParse(input);
      expect(result.success).toBe(false);
      expect(hasPath(result, [field])).toBe(true);
    },
  );

  it("normalizes a YAML date object to its YYYY-MM-DD string", () => {
    expect(
      articleSchema.parse({
        ...validArticle,
        publishDate: new Date("2026-01-05T00:00:00.000Z"),
      }).publishDate,
    ).toBe("2026-01-05");
  });

  it("rejects an unknown frontmatter key under the strict schema", () => {
    const result = articleSchema.safeParse({
      ...validArticle,
      extra: "not allowed",
    });
    expect(result.success).toBe(false);
  });
});
