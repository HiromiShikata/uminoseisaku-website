import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "../../_site");
const bookPagePath = resolve(root, "expo2027osaka/book/index.html");

describe("expo2027osaka booking page indexing", () => {
  it("is marked noindex in the built page", () => {
    const document = new DOMParser().parseFromString(
      readFileSync(bookPagePath, "utf8"),
      "text/html",
    );
    expect(
      document.querySelector<HTMLMetaElement>('meta[name="robots"]')?.content,
    ).toBe("noindex");
  });

  it("is absent from every sitemap in the build output", () => {
    const sitemapFiles = readdirSync(root).filter((name) =>
      /^sitemap.*\.xml$/.test(name),
    );
    for (const name of sitemapFiles) {
      expect(readFileSync(resolve(root, name), "utf8")).not.toContain(
        "/expo2027osaka/book",
      );
    }
  });
});
