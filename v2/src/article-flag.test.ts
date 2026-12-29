import { describe, expect, it } from "vitest";
import { articlePagesEnabled, ARTICLES_ENABLED_ENV } from "./article-flag";

describe("articlePagesEnabled", () => {
  it("uses the documented environment variable name", () => {
    expect(ARTICLES_ENABLED_ENV).toBe("UMINO_ARTICLES_ENABLED");
  });

  it.each([
    { value: undefined, expected: false },
    { value: "", expected: false },
    { value: "0", expected: false },
    { value: "false", expected: false },
    { value: "TRUE", expected: false },
    { value: " true", expected: false },
    { value: "true", expected: true },
  ])("returns $expected for $value", ({ value, expected }) => {
    expect(articlePagesEnabled(value)).toBe(expected);
  });
});
