import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const docsRoot = resolve(__dirname, "../../_site");
const pages = [
  "privacypolicy.html",
  "privacypolicy-en.html",
  "termsofservice.html",
  "privacypolicy-corporate-advisory.html",
  "support.html",
];
const markedV0317Sha256 =
  "bbba490b1b70d908d2c38d4386a0494f9b991df0e4a434d4f36dfecebbceec42";

describe("self-hosted marked v0.3.17", () => {
  it("matches the published marked@0.3.17 marked.min.js bytes", () => {
    const source = readFileSync(
      resolve(docsRoot, "vendor-marked-0.3.17.min.js"),
    );
    expect(createHash("sha256").update(source).digest("hex")).toBe(
      markedV0317Sha256,
    );
  });

  it.each(pages)(
    "loads marked from same-origin existing asset in %s",
    (page) => {
      const html = readFileSync(resolve(docsRoot, page), "utf8");
      const src = [...html.matchAll(/<script[^>]+src=["']([^"']+)["'][^>]*>/gi)]
        .map((match) => match[1])
        .find((value) => value.includes("marked"));
      expect(src).toBeDefined();
      expect(src).not.toContain("rawgit");
      const url = new URL(src!, "https://uminoseisaku.com/");
      expect(url.origin).toBe("https://uminoseisaku.com");
      const source = readFileSync(
        resolve(docsRoot, url.pathname.slice(1)),
        "utf8",
      );
      expect(source).toContain("marked - a markdown parser");
      const windowLike: Record<string, unknown> = {};
      new Function("window", "globalThis", source).call(
        windowLike,
        windowLike,
        windowLike,
      );
      expect(typeof windowLike.marked).toBe("function");
      expect((windowLike.marked as (value: string) => string)("# a")).toContain(
        '<h1 id="a">a</h1>',
      );
    },
  );
});
