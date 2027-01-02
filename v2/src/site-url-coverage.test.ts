import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

type SiteUrlCase = {
  sourcePath: string;
  redirectTarget?: string;
};

const repositoryRoot = resolve(__dirname, "..", "..");
const siteRoot = resolve(repositoryRoot, "_site");
const htmlFilesUnder = (directory: string): string[] =>
  readdirSync(directory).flatMap((entry) => {
    const path = resolve(directory, entry);
    if (statSync(path).isDirectory()) return htmlFilesUnder(path);
    return path.endsWith(".html") ? [path] : [];
  });

const preMigrationNoindexPages = [
  "expo2026/book/index.html",
  "expo2026/index.html",
  "expo2026/it-support/index.html",
  "expo2026/letter/index.html",
  "guide/ai/guide-7k2f9.html",
  "guide/ai/thanks.html",
  "lp-preview/assets/umino-ai-agent-development-field-record.html",
  "lp-preview/generative-ai/index.html",
  "lp-preview/system-development/index.html",
  "lp-preview/system-renewal/index.html",
  "lp-preview/thanks/consultation/index.html",
  "lp-preview/thanks/download/index.html",
  "ma/index.html",
  "termux-app/open/index.html",
];

const siteUrlCases: SiteUrlCase[] = [
  { sourcePath: "about.html" },
  { sourcePath: "data-analysis/index.html" },
  { sourcePath: "expo2026/book/index.html" },
  { sourcePath: "expo2026/giveaway/B07CBP9FFT/index.html" },
  { sourcePath: "expo2026/giveaway/B0825Y61Y7/index.html" },
  { sourcePath: "expo2026/giveaway/B08V4W9P6K/index.html" },
  { sourcePath: "expo2026/giveaway/B09KR9ZJZT/index.html" },
  { sourcePath: "expo2026/giveaway/B09PMLJ8VN/index.html" },
  { sourcePath: "expo2026/giveaway/B09PMN664N/index.html" },
  { sourcePath: "expo2026/giveaway/B0B8G8TJXL/index.html" },
  { sourcePath: "expo2026/giveaway/B0BR6PVKJV/index.html" },
  { sourcePath: "expo2026/giveaway/B0CY8D7LS5/index.html" },
  { sourcePath: "expo2026/giveaway/B0DF78DF6Q/index.html" },
  { sourcePath: "expo2026/giveaway/B0DNJ9Z9QT/index.html" },
  { sourcePath: "expo2026/giveaway/B0FK39WCG8/index.html" },
  { sourcePath: "expo2026/giveaway/B0FNMMLH4J/index.html" },
  { sourcePath: "expo2026/giveaway/B0G525PDPX/index.html" },
  { sourcePath: "expo2026/giveaway/B0G526QWFG/index.html" },
  { sourcePath: "expo2026/giveaway/B0G69ZRMJW/index.html" },
  { sourcePath: "expo2026/giveaway/B0GX12JQVQ/index.html" },
  { sourcePath: "expo2026/giveaway/index.html" },
  { sourcePath: "expo2026/giveaway/thanks.html" },
  { sourcePath: "expo2026/index.html" },
  { sourcePath: "expo2026/it-support/index.html" },
  { sourcePath: "expo2026/letter/index.html" },
  { sourcePath: "guide/ai/guide-7k2f9.html" },
  { sourcePath: "guide/ai/index.html" },
  { sourcePath: "guide/ai/thanks.html" },
  { sourcePath: "index.html" },
  {
    sourcePath:
      "lp-preview/assets/umino-ai-agent-development-field-record.html",
  },
  { sourcePath: "lp-preview/generative-ai/index.html" },
  { sourcePath: "lp-preview/system-development/index.html" },
  { sourcePath: "lp-preview/system-renewal/index.html" },
  { sourcePath: "lp-preview/thanks/consultation/index.html" },
  { sourcePath: "lp-preview/thanks/download/index.html" },
  { sourcePath: "ma/index.html" },
  { sourcePath: "partner/index.html" },
  { sourcePath: "private/ma/index.html" },
  {
    sourcePath: "md/ci-test.html",
    redirectTarget: "/support.html?item=ci-test",
  },
  {
    sourcePath: "md/gmail-label-script.html",
    redirectTarget: "/support.html?item=gmail-label-script",
  },
  {
    sourcePath: "md/privacypolicy-corporate-advisory.html",
    redirectTarget: "/privacypolicy-corporate-advisory.html",
  },
  {
    sourcePath: "md/privacypolicy-en.html",
    redirectTarget: "/privacypolicy-en.html",
  },
  {
    sourcePath: "md/privacypolicy.html",
    redirectTarget: "/privacypolicy.html",
  },
  {
    sourcePath: "md/termsofservice.html",
    redirectTarget: "/termsofservice.html",
  },
  { sourcePath: "privacypolicy-corporate-advisory.html" },
  { sourcePath: "privacypolicy-en.html" },
  { sourcePath: "privacypolicy.html" },
  { sourcePath: "storybook/iframe.html" },
  { sourcePath: "storybook/index.html" },
  { sourcePath: "storybook/manifests/components.html" },
  { sourcePath: "support.html" },
  { sourcePath: "termsofservice.html" },
  { sourcePath: "termux-app/open/index.html" },
  { sourcePath: "v2/index.html", redirectTarget: "/" },
  { sourcePath: "v2/support/index.html", redirectTarget: "/support.html" },
];

const markdownNames = readdirSync(resolve(repositoryRoot, "docs", "md"))
  .filter((fileName) => fileName.endsWith(".md"))
  .map((fileName) => fileName.slice(0, -".md".length));

const refreshTarget = (sourcePath: string): string | undefined =>
  readFileSync(resolve(siteRoot, sourcePath), "utf8").match(
    /<meta\s+http-equiv="refresh"\s+content="0;url=([^"]*)"/i,
  )?.[1];

const servedFile = (url: string): string => {
  const path = url.split("?")[0];
  return resolve(siteRoot, path === "/" ? "index.html" : path.slice(1));
};

describe("Astro site URL coverage", () => {
  it.each(siteUrlCases)(
    "serves $sourcePath",
    ({ sourcePath, redirectTarget }) => {
      const outputPath = resolve(siteRoot, sourcePath);
      expect(existsSync(outputPath)).toBe(true);

      if (redirectTarget) {
        expect(refreshTarget(sourcePath)).toBe(redirectTarget);
        expect(existsSync(servedFile(redirectTarget))).toBe(true);
      }
    },
  );

  it.each(markdownNames)(
    "redirects the .html URL of md/%s.md to a page showing it",
    (name) => {
      expect(existsSync(resolve(siteRoot, `md/${name}.md`))).toBe(true);
      const target = refreshTarget(`md/${name}.html`);
      expect([`/${name}.html`, `/support.html?item=${name}`]).toContain(target);
      expect(existsSync(servedFile(target ?? ""))).toBe(true);
    },
  );

  it("preserves required public files", () => {
    expect(existsSync(resolve(siteRoot, "CNAME"))).toBe(true);
    expect(readFileSync(resolve(siteRoot, "CNAME"), "utf8")).toBe(
      "uminoseisaku.com",
    );
    expect(
      readFileSync(resolve(siteRoot, "google8ac6c2c5c02c79f8.html"), "utf8"),
    ).toBe("google-site-verification: google8ac6c2c5c02c79f8.html");
    expect(existsSync(resolve(siteRoot, "robots.txt"))).toBe(true);
    expect(existsSync(resolve(siteRoot, ".well-known/assetlinks.json"))).toBe(
      true,
    );
    expect(existsSync(resolve(siteRoot, "js/ga4-init.js"))).toBe(true);
  });

  it("keeps the pre-migration robots noindex page set", () => {
    const noindexPages = htmlFilesUnder(siteRoot)
      .filter(
        (htmlFile) =>
          !htmlFile.includes(
            `${String.fromCharCode(47)}private${String.fromCharCode(47)}`,
          ),
      )
      .filter((htmlFile) => {
        const html = readFileSync(htmlFile, "utf8");
        return /<meta\b(?=[^>]*\bname=["']robots["'])(?=[^>]*\bcontent=["'][^"']*\bnoindex\b)/i.test(
          html,
        );
      })
      .map((htmlFile) => htmlFile.slice(siteRoot.length + 1))
      .sort();

    expect(noindexPages).toEqual([...preMigrationNoindexPages].sort());
  });

  it("keeps exactly one noindex robots meta on every private HTML page", () => {
    const privateHtmlFiles = htmlFilesUnder(resolve(siteRoot, "private"));

    expect(privateHtmlFiles.length).toBeGreaterThan(0);
    for (const htmlFile of privateHtmlFiles) {
      const robotsMetas = [
        ...readFileSync(htmlFile, "utf8").matchAll(
          /<meta\b(?=[^>]*\bname=["']robots["'])(?=[^>]*\bcontent=["'][^"']*["'])[^>]*>/gi,
        ),
      ];
      expect(robotsMetas, htmlFile).toHaveLength(1);
      expect(robotsMetas[0][0]).toMatch(
        /\bcontent=["'][^"']*\bnoindex\b[^"']*["']/i,
      );
    }
  });

  it("does not mention private pages in robots.txt or link to them from public HTML", () => {
    expect(readFileSync(resolve(siteRoot, "robots.txt"), "utf8")).not.toMatch(
      /private/i,
    );

    for (const htmlFile of htmlFilesUnder(siteRoot)) {
      if (
        htmlFile.includes(
          `${String.fromCharCode(47)}private${String.fromCharCode(47)}`,
        )
      )
        continue;
      const links = [
        ...readFileSync(htmlFile, "utf8").matchAll(
          /\b(?:href|src)=["']([^"']+)["']/gi,
        ),
      ].map((match) => match[1]);
      expect(
        links.filter((link) =>
          new URL(link, "https://example.test/").pathname.startsWith(
            "/private/",
          ),
        ),
        htmlFile,
      ).toEqual([]);
    }
  });

  it("keeps only the two redirect files under v2", () => {
    expect(
      readdirSync(resolve(siteRoot, "v2"), { recursive: true }).sort(),
    ).toEqual(["index.html", "support", "support/index.html"]);
  });
});
