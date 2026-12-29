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
  /<meta\s+http-equiv=["']refresh["']/i.test(html);

const isNoindex = (html: string): boolean =>
  /<meta\b(?=[^>]*\bname=["']robots["'])(?=[^>]*\bcontent=["'][^"']*\bnoindex\b)/i.test(
    html,
  );

const indexableHtmlFiles = (): string[] =>
  htmlFilesUnder(siteRoot).filter((file) => {
    const html = readFileSync(file, "utf8");
    return !isRedirect(html) && !isNoindex(html);
  });

const extractUrls = (xml: string): string[] =>
  [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) =>
    match[1]
      .replaceAll("&amp;", "&")
      .replaceAll("&lt;", "<")
      .replaceAll("&gt;", ">"),
  );

const metaContent = (html: string, property: string): string | undefined =>
  html.match(
    new RegExp(
      `<meta\\s+property=["']${property}["']\\s+content=["']([^"']+)["']`,
      "i",
    ),
  )?.[1];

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

      for (const block of html.matchAll(
        /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
      )) {
        expect(() => JSON.parse(block[1]), htmlFile).not.toThrow();
      }
    }
  });

  it("publishes RSS and sitemap files with only indexable URLs", () => {
    expect(existsSync(resolve(siteRoot, "rss.xml"))).toBe(true);
    expect(existsSync(resolve(siteRoot, "sitemap.xml"))).toBe(true);

    const sitemap = readFileSync(resolve(siteRoot, "sitemap.xml"), "utf8");
    const sitemapUrls = extractUrls(sitemap);
    const indexableUrls = indexableHtmlFiles().map(servedUrlFor);
    expect(sitemapUrls).toEqual(expect.arrayContaining(indexableUrls));
    expect(sitemapUrls).not.toEqual(
      expect.arrayContaining([
        "/private/",
        "/storybook/",
        "/guide/ai/thanks.html",
        "/works/",
        "/news/",
      ]),
    );
    expect(sitemapUrls.some((url) => url.includes("/private/"))).toBe(false);
    expect(sitemapUrls.some((url) => url.includes("/storybook/"))).toBe(false);
    expect(sitemapUrls.some((url) => url.includes("/thanks/"))).toBe(false);
  });

  it("records the sitemap in robots.txt without a Disallow directive", () => {
    const robots = readFileSync(resolve(siteRoot, "robots.txt"), "utf8");
    expect(robots).toContain("Sitemap: https://uminoseisaku.com/sitemap.xml");
    expect(robots).not.toMatch(/^Disallow:/m);
  });

  it("does not publish fictional sample content or empty article navigation", () => {
    for (const file of htmlFilesUnder(siteRoot)) {
      expect(readFileSync(file, "utf8")).not.toContain(
        "Fictional article title",
      );
    }
    for (const file of htmlFilesUnder(siteRoot)) {
      const html = readFileSync(file, "utf8");
      if (file.endsWith("/index.html") || file.endsWith("index.html")) {
        expect(html).not.toMatch(/href=["']\/(?:works|news)\/["']/);
      }
    }
  });
});
