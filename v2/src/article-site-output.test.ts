import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const repositoryRoot = resolve(__dirname, "..", "..");
const siteRoot = resolve(repositoryRoot, "_site");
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
    return tag.match(/\bcontent=["']([^"']+)["']/i)?.[1];
  }
  return undefined;
};

const jsonLdBlocks = (html: string): string[] =>
  [
    ...html.matchAll(
      /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
    ),
  ].map((match) => match[1]);

describe("article site output", () => {
  it("requires a built site output for build-output assertions", () => {
    expect(existsSync(siteRoot), `Expected generated site at ${siteRoot}`).toBe(
      true,
    );
  });

  it("gives every indexable page a canonical URL, absolute social image, and parseable JSON-LD", () => {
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
      expect(existsSync(resolve(siteRoot, imagePath.slice(1))), htmlFile).toBe(
        true,
      );

      const blocks = jsonLdBlocks(html);
      expect(blocks.length, htmlFile).toBeGreaterThan(0);
      for (const block of blocks) {
        expect(() => JSON.parse(block), htmlFile).not.toThrow();
      }
    }
  });

  it("removes article output and keeps a sitemap containing exactly the indexable URLs", () => {
    expect(existsSync(resolve(siteRoot, "works"))).toBe(false);
    expect(existsSync(resolve(siteRoot, "news"))).toBe(false);
    expect(existsSync(resolve(siteRoot, "rss.xml"))).toBe(false);
    expect(existsSync(resolve(siteRoot, "sitemap.xml"))).toBe(true);

    const sitemap = readFileSync(resolve(siteRoot, "sitemap.xml"), "utf8");
    const sitemapUrls = extractUrls(sitemap).sort();
    const indexableUrls = indexableHtmlFiles()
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
    expect(sitemapUrls.some((url) => url.includes("/private/"))).toBe(false);
    expect(sitemapUrls.some((url) => url.includes("/storybook/"))).toBe(false);
  });

  it("records the sitemap in robots.txt without a Disallow directive", () => {
    const robots = readFileSync(resolve(siteRoot, "robots.txt"), "utf8");
    expect(robots).toContain("Sitemap: https://uminoseisaku.com/sitemap.xml");
    expect(robots).not.toMatch(/^Disallow:/m);
  });

  it("removes article navigation and fixture titles when articles are disabled", () => {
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
  });

  it("does not publish an article feed in the disabled output", () => {
    expect(existsSync(resolve(siteRoot, "rss.xml"))).toBe(false);
  });
});
