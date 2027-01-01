import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const repositoryRoot = resolve(__dirname, "..", "..");
const articlesOn = Boolean(process.env.UMINO_ARTICLES_ON_OUTPUT);
const siteRoot = articlesOn
  ? resolve(process.cwd(), process.env.UMINO_ARTICLES_ON_OUTPUT as string)
  : resolve(repositoryRoot, "_site");
const siteOrigin = "https://uminoseisaku.com";

const htmlFilesUnder = (directory: string): string[] =>
  readdirSync(directory).flatMap((entry) => {
    const path = resolve(directory, entry);
    if (statSync(path).isDirectory()) return htmlFilesUnder(path);
    return path.endsWith(".html") ? [path] : [];
  });

const servedUrlFor = (htmlFile: string): string => {
  const relativePath = htmlFile.slice(siteRoot.length + 1);
  if (relativePath === "index.html") return "/";
  if (relativePath.endsWith("/index.html")) {
    return `/${relativePath.slice(0, -"index.html".length)}`;
  }
  return `/${relativePath}`;
};

const isRedirect = (html: string): boolean =>
  /<meta\b[^>]*\bhttp-equiv=["']refresh["']/i.test(html);

const isNoindex = (html: string): boolean =>
  [...html.matchAll(/<meta\b[^>]*>/gi)].some((match) => {
    const tag = match[0];
    return (
      /\bname=["']robots["']/i.test(tag) &&
      /\bcontent=["'][^"']*\bnoindex\b/i.test(tag)
    );
  });

const indexableHtmlFiles = (): string[] =>
  htmlFilesUnder(siteRoot).filter((file) => {
    const relativePath = file.slice(siteRoot.length + 1);
    const fileName = relativePath.split("/").at(-1) ?? "";
    const html = readFileSync(file, "utf8");
    return (
      !relativePath.startsWith("private/") &&
      !relativePath.startsWith("storybook/") &&
      !/^google[0-9a-f]+\.html$/i.test(fileName) &&
      !isRedirect(html) &&
      !isNoindex(html)
    );
  });

const nonRedirectHtmlFiles = (): string[] =>
  htmlFilesUnder(siteRoot).filter((file) => {
    const relativePath = file.slice(siteRoot.length + 1);
    const fileName = relativePath.split("/").at(-1) ?? "";
    return (
      !relativePath.startsWith("storybook/") &&
      !/^google[0-9a-f]+\.html$/i.test(fileName) &&
      !isRedirect(readFileSync(file, "utf8"))
    );
  });

const extractUrls = (xml: string): string[] =>
  [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) =>
    match[1]
      .replaceAll("&amp;", "&")
      .replaceAll("&lt;", "<")
      .replaceAll("&gt;", ">"),
  );

const metaContent = (html: string, key: string): string | undefined => {
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = match[0];
    if (!new RegExp(`(?:name|property)=["']${key}["']`, "i").test(tag)) {
      continue;
    }
    return tag.match(/\bcontent=["']([^"']*)["']/i)?.[1];
  }
  return undefined;
};

const jsonLdBlocks = (html: string): string[] =>
  [
    ...html.matchAll(
      /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
    ),
  ].map((match) => match[1]);

const jsonLdPageUrls = (html: string): string[] =>
  jsonLdBlocks(html).flatMap((block) => {
    const value = JSON.parse(block) as {
      "@type"?: string | string[];
      url?: string;
      mainEntityOfPage?: string | { "@id"?: string };
    };
    const types = Array.isArray(value["@type"])
      ? value["@type"]
      : [value["@type"]];
    if (
      !types.some((type) =>
        ["WebPage", "Article", "NewsArticle"].includes(type ?? ""),
      )
    ) {
      return [];
    }
    const mainEntityUrl =
      typeof value.mainEntityOfPage === "string"
        ? value.mainEntityOfPage
        : value.mainEntityOfPage?.["@id"];
    return [value.url, mainEntityUrl].filter(
      (url): url is string => url !== undefined,
    );
  });

const assertPageMetadata = (htmlFile: string): void => {
  const html = readFileSync(htmlFile, "utf8");
  const servedUrl = `${siteOrigin}${servedUrlFor(htmlFile)}`;
  const description = metaContent(html, "description") ?? "";
  expect(description, htmlFile).not.toBe("");
  expect(metaContent(html, "og:description"), htmlFile).toBe(description);
  expect(metaContent(html, "twitter:description"), htmlFile).toBe(description);
  expect(metaContent(html, "og:url"), htmlFile).toBe(servedUrl);
  expect(html, htmlFile).toContain(
    `<link rel="canonical" href="${servedUrl}">`,
  );
  for (const jsonLdUrl of jsonLdPageUrls(html)) {
    expect(jsonLdUrl, htmlFile).toBe(servedUrl);
  }
};

describe("article site output", () => {
  it("requires a built site output for build-output assertions", () => {
    expect(existsSync(siteRoot), `Expected generated site at ${siteRoot}`).toBe(
      true,
    );
  });

  it.runIf(articlesOn)(
    "gives every indexable page a canonical URL, absolute social image, and parseable JSON-LD",
    () => {
      for (const htmlFile of indexableHtmlFiles()) {
        const html = readFileSync(htmlFile, "utf8");
        const servedUrl = servedUrlFor(htmlFile);
        expect(html, htmlFile).toContain(
          `rel="canonical" href="${siteOrigin}${servedUrl}"`,
        );
        expect(metaContent(html, "og:image"), htmlFile).toMatch(
          new RegExp(`^${siteOrigin}/`),
        );
        expect(metaContent(html, "twitter:image"), htmlFile).toMatch(
          new RegExp(`^${siteOrigin}/`),
        );

        const imagePath = new URL(metaContent(html, "og:image") ?? "").pathname;
        expect(
          existsSync(resolve(siteRoot, imagePath.slice(1))),
          htmlFile,
        ).toBe(true);

        const blocks = jsonLdBlocks(html);
        expect(blocks.length, htmlFile).toBeGreaterThan(0);
        for (const block of blocks) {
          expect(() => JSON.parse(block), htmlFile).not.toThrow();
        }
      }
    },
  );

  it.runIf(articlesOn)(
    "keeps descriptions and page URLs aligned on every sitemap page",
    () => {
      const sitemap = readFileSync(resolve(siteRoot, "sitemap.xml"), "utf8");
      for (const url of extractUrls(sitemap)) {
        const pathname = new URL(url).pathname;
        const relativePath = pathname.endsWith(".html")
          ? pathname.slice(1)
          : pathname === "/"
            ? "index.html"
            : `${pathname.slice(1)}index.html`;
        assertPageMetadata(resolve(siteRoot, relativePath));
        if (pathname === "/") {
          expect(
            metaContent(
              readFileSync(resolve(siteRoot, relativePath), "utf8"),
              "description",
            ),
          ).toBe(
            "ソフトウェアの設計・開発・運用、セキュリティ改善、AIエージェントの導入を支援します。",
          );
        }
      }
    },
  );

  it.runIf(articlesOn)(
    "keeps canonical, social, and structured-data URLs equal to served URLs",
    () => {
      for (const htmlFile of nonRedirectHtmlFiles()) {
        const html = readFileSync(htmlFile, "utf8");
        const servedUrl = `${siteOrigin}${servedUrlFor(htmlFile)}`;
        expect(html, htmlFile).toContain(
          `<link rel="canonical" href="${servedUrl}">`,
        );
        expect(metaContent(html, "og:url"), htmlFile).toBe(servedUrl);
        for (const jsonLdUrl of jsonLdPageUrls(html)) {
          expect(jsonLdUrl, htmlFile).toBe(servedUrl);
        }
      }
    },
  );

  it.runIf(articlesOn)(
    "publishes the required PNG assets without the unrelated logo",
    () => {
      const pngDimensions = (relativePath: string) => {
        const bytes = readFileSync(resolve(siteRoot, relativePath));
        return {
          width: bytes.readUInt32BE(16),
          height: bytes.readUInt32BE(20),
        };
      };
      expect(pngDimensions("img/umino-social-card.png")).toEqual({
        width: 1200,
        height: 630,
      });
      const logoDimensions = pngDimensions("img/umino-logo-ja.png");
      expect(logoDimensions.width).toBeGreaterThanOrEqual(112);
      expect(logoDimensions.height).toBeGreaterThanOrEqual(112);
      for (const htmlFile of htmlFilesUnder(siteRoot)) {
        expect(readFileSync(htmlFile, "utf8"), htmlFile).not.toContain(
          "/img/logo.png",
        );
      }
    },
  );

  it.runIf(articlesOn)(
    "keeps a sitemap containing exactly the indexable URLs",
    () => {
      expect(existsSync(resolve(siteRoot, "sitemap.xml"))).toBe(true);

      const sitemap = readFileSync(resolve(siteRoot, "sitemap.xml"), "utf8");
      const sitemapUrls = extractUrls(sitemap).sort();
      const indexableUrls = indexableHtmlFiles()
        .filter((file) => !/\/thanks(?:\/|\.html$)/.test(servedUrlFor(file)))
        .map((file) => `${siteOrigin}${servedUrlFor(file)}`)
        .sort();
      expect(sitemapUrls).toEqual(indexableUrls);
      expect(
        sitemapUrls.some((url) => url.endsWith("/google8ac6c2c5c02c79f8.html")),
      ).toBe(false);
      expect(sitemapUrls).not.toContain(
        `${siteOrigin}/guide/ai/guide-7k2f9.html`,
      );
      expect(sitemapUrls).not.toContain(`${siteOrigin}/guide/ai/thanks.html`);
      expect(
        sitemapUrls.some((url) => url.startsWith(`${siteOrigin}/private/`)),
      ).toBe(false);
      expect(
        sitemapUrls.some((url) => url.startsWith(`${siteOrigin}/storybook/`)),
      ).toBe(false);
      expect(
        sitemapUrls.some((url) => /\/thanks(?:\/|\.html|$)/.test(url)),
      ).toBe(false);
      expect(sitemapUrls.some((url) => /\/v2(?:\/|\.html|$)/.test(url))).toBe(
        false,
      );
      expect(sitemapUrls.some((url) => url.includes("/md/"))).toBe(false);
    },
  );

  it.runIf(articlesOn)(
    "records the sitemap in robots.txt without a Disallow directive",
    () => {
      const robots = readFileSync(resolve(siteRoot, "robots.txt"), "utf8");
      expect(robots).toContain("Sitemap: https://uminoseisaku.com/sitemap.xml");
      expect(robots).not.toMatch(/^Disallow:/m);
    },
  );

  it.runIf(!articlesOn)(
    "removes article navigation and fixture titles when articles are disabled",
    () => {
      for (const file of htmlFilesUnder(siteRoot)) {
        const html = readFileSync(file, "utf8");
        for (const fixtureTitle of [
          "Fictional article title",
          "Fictional title",
          "Fictional headline",
        ]) {
          expect(html, file).not.toContain(fixtureTitle);
        }
      }

      expect(existsSync(resolve(siteRoot, "works.html"))).toBe(false);
      expect(existsSync(resolve(siteRoot, "news.html"))).toBe(false);
      for (const file of htmlFilesUnder(siteRoot)) {
        const html = readFileSync(file, "utf8");
        expect(html, file).not.toMatch(/href=["']\/works\/["']/);
        expect(html, file).not.toMatch(/href=["']\/news\/["']/);
      }
    },
  );

  it.runIf(!articlesOn)(
    "does not publish an article feed in the disabled output",
    () => {
      expect(existsSync(resolve(siteRoot, "rss.xml"))).toBe(false);
    },
  );

  it.runIf(!articlesOn)(
    "keeps the disabled output free of the SEO head, sitemap, feed and article pages",
    () => {
      for (const htmlFile of indexableHtmlFiles()) {
        const html = readFileSync(htmlFile, "utf8");
        expect(html, htmlFile).not.toMatch(
          /<link\b[^>]*\brel=["']canonical["']/i,
        );
        expect(html, htmlFile).not.toMatch(/property=["']og:/i);
        expect(html, htmlFile).not.toMatch(/application\/ld\+json/i);
      }
      expect(existsSync(resolve(siteRoot, "sitemap.xml"))).toBe(false);
      expect(existsSync(resolve(siteRoot, "works"))).toBe(false);
      expect(existsSync(resolve(siteRoot, "news"))).toBe(false);
      expect(existsSync(resolve(siteRoot, "rss.xml"))).toBe(false);
      expect(readFileSync(resolve(siteRoot, "robots.txt"), "utf8")).not.toMatch(
        /Sitemap:/,
      );
    },
  );
});
