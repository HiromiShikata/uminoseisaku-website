import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const siteRoot = resolve(__dirname, "../../_site");

describe("umino-reply while unpublished (the committed default)", () => {
  it("builds no /umino-reply/ page", () => {
    expect(existsSync(resolve(siteRoot, "umino-reply"))).toBe(false);
    expect(existsSync(resolve(siteRoot, "umino-reply.html"))).toBe(false);
  });

  it("leaves no entry for /umino-reply/ in the sitemap when one is built", () => {
    const sitemap = resolve(siteRoot, "sitemap.xml");
    if (!existsSync(sitemap)) return;
    expect(readFileSync(sitemap, "utf8")).not.toContain("/umino-reply/");
  });
});
