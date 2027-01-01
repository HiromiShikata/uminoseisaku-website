import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import { articlePagesEnabled, ARTICLES_ENABLED_ENV } from "./article-flag";

const nodeArticleFlag = createRequire(import.meta.url)(
  "../article-flag.mjs",
) as {
  articlePagesEnabled: (value: string | undefined) => boolean;
  ARTICLES_ENABLED_ENV: string;
};

describe("articlePagesEnabled", () => {
  it.each([
    ["TypeScript", ARTICLES_ENABLED_ENV],
    ["Node", nodeArticleFlag.ARTICLES_ENABLED_ENV],
  ])(
    "uses the documented environment variable name in %s",
    (_module, value) => {
      expect(value).toBe("UMINO_ARTICLES_ENABLED");
    },
  );

  it.each([
    { value: undefined, expected: false },
    { value: "", expected: false },
    { value: "0", expected: false },
    { value: "false", expected: false },
    { value: "TRUE", expected: false },
    { value: " true", expected: false },
    { value: "true", expected: true },
  ])("returns $expected for $value in both modules", ({ value, expected }) => {
    expect(articlePagesEnabled(value)).toBe(expected);
    expect(nodeArticleFlag.articlePagesEnabled(value)).toBe(expected);
  });
});
