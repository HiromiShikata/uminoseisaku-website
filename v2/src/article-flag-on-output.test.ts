import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const siteRoot = resolve(
  process.cwd(),
  process.env.UMINO_ARTICLES_ON_OUTPUT ?? "../_site-articles-on",
);

const readSiteFile = (relativePath: string): string =>
  readFileSync(resolve(siteRoot, relativePath), "utf8");

describe.runIf(Boolean(process.env.UMINO_ARTICLES_ON_OUTPUT))(
  "article flag-on output",
  () => {
    it("publishes public article lists and details", () => {
      expect(existsSync(resolve(siteRoot, "works/index.html"))).toBe(true);
      expect(existsSync(resolve(siteRoot, "news/index.html"))).toBe(true);
      expect(readSiteFile("works/index.html")).toContain(
        "Fictional sample work",
      );
      expect(readSiteFile("news/index.html")).toContain(
        "Fictional sample news",
      );
      expect(
        existsSync(resolve(siteRoot, "works/fictional-sample-work/index.html")),
      ).toBe(true);
      expect(readSiteFile("works/fictional-sample-work/index.html")).toContain(
        "data-article-body",
      );
      expect(
        existsSync(resolve(siteRoot, "works/fictional-future-work/index.html")),
      ).toBe(false);
    });

    it("publishes current articles in RSS and sitemap but excludes future articles", () => {
      const rss = readSiteFile("rss.xml");
      expect(rss).toContain("Fictional sample work");
      expect(rss).not.toContain("Fictional future work");

      const sitemap = readSiteFile("sitemap.xml");
      for (const path of [
        "/works/",
        "/news/",
        "/works/fictional-sample-work/",
      ]) {
        expect(sitemap).toContain(`https://uminoseisaku.com${path}`);
      }
      expect(sitemap).not.toContain("/works/fictional-future-work/");
    });

    it("links article lists from the home header and adds article JSON-LD", () => {
      const home = readSiteFile("index.html");
      const header = home.match(/<header\b[\s\S]*?<\/header>/i)?.[0] ?? "";
      expect(header).toContain('href="/works/"');
      expect(header).toContain('href="/news/"');

      const detail = readSiteFile("works/fictional-sample-work/index.html");
      expect(detail).toContain(
        '<link rel="canonical" href="https://uminoseisaku.com/works/fictional-sample-work/">',
      );
      const blocks = [
        ...detail.matchAll(
          /<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi,
        ),
      ];
      expect(
        blocks.some(([, block]) => JSON.parse(block)["@type"] === "Article"),
      ).toBe(true);
    });
  },
);
