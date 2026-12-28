import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const v2Root = resolve(__dirname, "../../docs/v2");

const scriptSources = (html: string): string[] =>
  [...html.matchAll(/"(\/v2\/[^"]+\.js)"/g)].map((match) => match[1]);

describe("docs/v2 published JavaScript", () => {
  it("is served by GitHub Pages, which skips directories starting with an underscore", () => {
    const html = readFileSync(resolve(v2Root, "index.html"), "utf8");
    const sources = scriptSources(html);
    expect(sources.length).toBeGreaterThan(0);
    for (const source of sources) {
      const relative = source.replace(/^\/?v2\//, "").replace(/^\.?\//, "");
      const [firstSegment] = relative.split("/");
      expect(firstSegment.startsWith("_")).toBe(false);
      expect(existsSync(resolve(v2Root, relative))).toBe(true);
    }
  });
});
