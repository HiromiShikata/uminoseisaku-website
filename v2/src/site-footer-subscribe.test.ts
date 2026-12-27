import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const repositoryRoot = resolve(__dirname, "..", "..");
const siteRoot = resolve(repositoryRoot, "_site");
const pageCandidates = {
  about: ["about/index.html", "about.html"],
  support: ["support/index.html", "support.html"],
  privacypolicy: ["privacypolicy/index.html", "privacypolicy.html"],
  termsofservice: ["termsofservice/index.html", "termsofservice.html"],
};
const subscribeHref =
  "mailto:subscribe-request@uminoseisaku.com?subject=Subscribe%20to%20Our%20Newsletter&amp;body=Please%20send%20this%20email%20to%20the%20subscription.%0D%0AThank%20you.";
const footerLinks = [
  '<a href="/privacypolicy.html">プライバシーポリシー</a>',
  '<a href="/termsofservice.html">利用規約</a>',
  '<a href="/about.html">会社案内</a>',
  '<a href="/#services">サービス</a>',
];

function pageOutput(candidates: string[]): string {
  const relativePath = candidates.find((candidate) =>
    existsSync(resolve(siteRoot, candidate)),
  );
  if (!relativePath) {
    throw new Error(`Missing built page: ${candidates.join(" or ")}`);
  }
  return readFileSync(resolve(siteRoot, relativePath), "utf8");
}

describe("built site footer subscribe link", () => {
  it.each(Object.entries(pageCandidates))(
    "has the exact subscribe mailto href on %s",
    (_pageName, candidates) => {
      const output = pageOutput(candidates);
      expect(output).toContain(`href="${subscribeHref}"`);
    },
  );

  it.each(Object.entries(pageCandidates))(
    "keeps every pre-migration footer link on %s",
    (_pageName, candidates) => {
      const output = pageOutput(candidates);
      for (const footerLink of footerLinks) {
        expect(output).toContain(footerLink);
      }
    },
  );
});
