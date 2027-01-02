import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { resolve, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { sitemapUrlsFromPages } from "../sitemap-build.mjs";

const articlesOnOutputEnabled = Boolean(process.env.UMINO_ARTICLES_ON_OUTPUT);
const siteRoot = resolve(
  process.cwd(),
  process.env.UMINO_ARTICLES_ON_OUTPUT ?? "../_site-articles-on",
);

const readSiteFile = (relativePath: string): string =>
  readFileSync(resolve(siteRoot, relativePath), "utf8");

const servedUrlFor = (relativePath: string): string => {
  if (relativePath === "index.html") return "/";
  if (relativePath.endsWith("/index.html")) {
    return `/${relativePath.slice(0, -"index.html".length)}`;
  }
  return `/${relativePath}`;
};

const htmlFilesUnder = (directory: string): string[] =>
  readdirSync(directory).flatMap((entry) => {
    const path = resolve(directory, entry);
    return statSync(path).isDirectory()
      ? htmlFilesUnder(path)
      : path.endsWith(".html")
        ? [path]
        : [];
  });

const jsonLdBlocks = (html: string): string[] =>
  [
    ...html.matchAll(
      /<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi,
    ),
  ].map(([, block]) => block);

describe.runIf(Boolean(process.env.UMINO_ARTICLES_ON_OUTPUT))(
  "article flag-on output",
  () => {
    it("publishes public article lists and details", () => {
      expect(existsSync(resolve(siteRoot, "works/index.html"))).toBe(true);
      expect(existsSync(resolve(siteRoot, "news/index.html"))).toBe(true);
      expect(readSiteFile("works/index.html")).toContain(
        "架空の業務システム刷新の見本",
      );
      expect(readSiteFile("news/index.html")).toContain("架空のお知らせの見本");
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
      expect(rss).toContain("架空の業務システム刷新の見本");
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

    it("renders formatted dates and article consultation navigation", () => {
      for (const [path, listLabel] of [
        ["works/fictional-sample-work/index.html", "実績の一覧へ戻る"],
        ["news/fictional-sample-news/index.html", "ニュースの一覧へ戻る"],
      ] as const) {
        const detail = readSiteFile(path);
        expect(detail).toContain(
          '<time datetime="2026-01-05">2026年1月5日</time>',
        );
        const bodyEnd = detail.indexOf(
          "</div>",
          detail.indexOf("data-article-body"),
        );
        const afterBody = detail.slice(bodyEnd);
        expect(afterBody).toMatch(
          /<a[^>]*href="mailto:contact@uminoseisaku.com"[^>]*data-cta-id="article_consultation"[^>]*>相談する<\/a>/,
        );
        expect(afterBody).toContain(
          `href="/${path.startsWith("works") ? "works" : "news"}/">${listLabel}</a>`,
        );
      }
    });

    it("renders the fictional article body content contract", () => {
      for (const path of [
        "works/fictional-sample-work/index.html",
        "news/fictional-sample-news/index.html",
      ]) {
        const detail = readSiteFile(path);
        expect(detail.match(/<h1\b[^>]*>/g) ?? [], path).toHaveLength(1);
        expect(detail, path).toMatch(/<h2\b[^>]*>/);
        expect(detail, path).toMatch(/<ul>[\s\S]*<li>[\s\S]*<\/li>/);
        expect(detail, path).toMatch(/<ol>[\s\S]*<li>[\s\S]*<\/li>/);
        expect(detail, path).toMatch(/<table>[\s\S]*<th\b[^>]*>[\s\S]*<\/th>/);
        expect(detail).toContain('src="/img/umino-social-card.png"');
        expect(detail).toContain('href="https://example.com/"');
      }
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

    it("publishes the social card and organization logo assets", () => {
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
    });

    it("does not use the unrelated logo in social metadata or JSON-LD", () => {
      const sitemap = readSiteFile("sitemap.xml");
      for (const [, url] of sitemap.matchAll(/<loc>(.*?)<\/loc>/g)) {
        const pathname = new URL(url).pathname;
        const relativePath = pathname.endsWith(".html")
          ? pathname.slice(1)
          : pathname === "/"
            ? "index.html"
            : `${pathname.slice(1)}index.html`;
        const html = readSiteFile(relativePath);
        const head = html.match(/<head>[\s\S]*?<\/head>/i)?.[0] ?? "";
        expect(head, relativePath).not.toContain(
          'og:image" content="https://uminoseisaku.com/img/logo.png',
        );
        expect(head, relativePath).not.toContain(
          'twitter:image" content="https://uminoseisaku.com/img/logo.png',
        );
        const jsonLd = [
          ...head.matchAll(
            /<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi,
          ),
        ].map(([, block]) => block);
        expect(jsonLd.join("\n"), relativePath).not.toContain("/img/logo.png");
      }
    });

    it("gives every sitemap page a non-empty matching description", () => {
      const sitemap = readSiteFile("sitemap.xml");
      const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(
        ([, url]) => url,
      );
      for (const url of urls) {
        const pathname = new URL(url).pathname;
        const relativePath = pathname.endsWith(".html")
          ? pathname.slice(1)
          : pathname === "/"
            ? "index.html"
            : `${pathname.slice(1)}index.html`;
        const html = readSiteFile(relativePath);
        const description =
          html.match(/<meta name="description" content="([^"]+)"/)?.[1] ?? "";
        expect(description.length, relativePath).toBeGreaterThan(0);
        expect(html, relativePath).toContain(
          `<meta property="og:description" content="${description}"`,
        );
        expect(html, relativePath).toContain(
          `<meta name="twitter:description" content="${description}"`,
        );
        if (new URL(url).pathname === "/") {
          expect(description).toBe(
            "ソフトウェアの設計・開発・運用、セキュリティ改善、AIエージェントの導入を支援します。",
          );
        }
      }
      expect(sitemap).not.toMatch(/<loc>[^<]*\/thanks(?:\/|\.html|<)/);
      expect(sitemap).not.toMatch(/<loc>[^<]*\/v2(?:\/|\.html|<)/);
      expect(sitemap).not.toMatch(/<loc>[^<]*\/md\/[^<]*<\/loc>/);
      expect(sitemap).not.toMatch(/<loc>[^<]*\/google[0-9a-f]+\.html<\/loc>/i);
    });

    it("uses the served URL for every page canonical and structured-data URL", () => {
      for (const htmlFile of htmlFilesUnder(siteRoot)) {
        const relativePath = htmlFile.slice(siteRoot.length + 1);
        const html = readFileSync(htmlFile, "utf8");
        if (
          relativePath.startsWith("storybook/") ||
          /^google[0-9a-f]+\.html$/i.test(
            relativePath.split("/").at(-1) ?? "",
          ) ||
          /<meta\b[^>]*\bhttp-equiv=["']refresh["']/i.test(html)
        )
          continue;
        const servedUrl = `https://uminoseisaku.com${servedUrlFor(relativePath)}`;
        expect(html, relativePath).toContain(
          `<link rel="canonical" href="${servedUrl}">`,
        );
        expect(html, relativePath).toContain(
          `<meta property="og:url" content="${servedUrl}">`,
        );
        for (const block of jsonLdBlocks(html)) {
          const value = JSON.parse(block) as {
            "@type"?: string;
            url?: string;
            mainEntityOfPage?: string | { "@id"?: string };
          };
          if (
            ["WebPage", "Article", "NewsArticle"].includes(value["@type"] ?? "")
          ) {
            const mainEntityUrl =
              typeof value.mainEntityOfPage === "string"
                ? value.mainEntityOfPage
                : value.mainEntityOfPage?.["@id"];
            for (const structuredUrl of [value.url, mainEntityUrl].filter(
              (url): url is string => url !== undefined,
            )) {
              expect(structuredUrl, relativePath).toBe(servedUrl);
            }
          }
        }
      }
      for (const htmlFile of htmlFilesUnder(siteRoot)) {
        const html = readFileSync(htmlFile, "utf8");
        expect(html, htmlFile).not.toContain("/img/logo.png");
      }
    });
  },
);

const origin = "https://uminoseisaku.com";
const socialImageUrl = `${origin}/img/umino-social-card.png`;
const pageTypesWithUrl = new Set([
  "WebPage",
  "CollectionPage",
  "Article",
  "NewsArticle",
]);

const decodeAttributeText = (value: string): string =>
  value
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");

const metaContent = (html: string, pattern: RegExp): string | undefined => {
  const match = html.match(pattern);
  return match ? decodeAttributeText(match[1] ?? "") : undefined;
};

const wholeOutputPages = (): { relativePath: string; html: string }[] =>
  htmlFilesUnder(siteRoot).map((path) => ({
    relativePath: path
      .slice(siteRoot.length + 1)
      .split(sep)
      .join("/"),
    html: readFileSync(path, "utf8"),
  }));

describe.runIf(Boolean(process.env.UMINO_ARTICLES_ON_OUTPUT))(
  "indexable pages across the whole flag-on output",
  () => {
    const pages = articlesOnOutputEnabled ? wholeOutputPages() : [];
    const indexableUrls: string[] = articlesOnOutputEnabled
      ? sitemapUrlsFromPages(pages, origin)
      : [];
    const sitemapUrls = articlesOnOutputEnabled
      ? [
          ...readSiteFile("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g),
        ].map(([, url]) => url)
      : [];

    it("includes the new case and technology routes among the indexable pages", () => {
      expect(indexableUrls).toContain(`${origin}/cases/`);
      expect(indexableUrls).toContain(`${origin}/technologies/`);
      expect(indexableUrls).toContain(`${origin}/works/`);
      expect(indexableUrls).toContain(`${origin}/news/`);
      expect(
        indexableUrls.filter((url) => url.startsWith(`${origin}/cases/`))
          .length,
      ).toBeGreaterThan(1);
    });

    it("lists every indexable page in sitemap.xml and no other page", () => {
      expect([...sitemapUrls].sort()).toEqual(indexableUrls);
    });

    it("keeps noindex pages out of sitemap.xml", () => {
      for (const { relativePath, html } of pages) {
        if (!/<meta\b[^>]*name=["']robots["'][^>]*noindex/i.test(html))
          continue;
        expect(sitemapUrls, relativePath).not.toContain(
          `${origin}${servedUrlFor(relativePath)}`,
        );
      }
    });

    it("gives every indexable page a canonical, og:url, description, social image and page JSON-LD with the served URL", () => {
      const failures: string[] = [];
      for (const { relativePath, html } of pages) {
        const url = `${origin}${servedUrlFor(relativePath)}`;
        if (!indexableUrls.includes(url)) continue;
        const description = metaContent(
          html,
          /<meta name="description" content="([^"]*)"/,
        );
        const checks: [string, unknown, unknown][] = [
          [
            "canonical",
            metaContent(html, /<link rel="canonical" href="([^"]*)"/),
            url,
          ],
          [
            "og:url",
            metaContent(html, /<meta property="og:url" content="([^"]*)"/),
            url,
          ],
          [
            "og:description",
            metaContent(
              html,
              /<meta property="og:description" content="([^"]*)"/,
            ),
            description,
          ],
          [
            "twitter:description",
            metaContent(
              html,
              /<meta name="twitter:description" content="([^"]*)"/,
            ),
            description,
          ],
          [
            "og:image",
            metaContent(html, /<meta property="og:image" content="([^"]*)"/),
            socialImageUrl,
          ],
          [
            "twitter:image",
            metaContent(html, /<meta name="twitter:image" content="([^"]*)"/),
            socialImageUrl,
          ],
        ];
        if (!description) {
          failures.push(`${relativePath} has an empty meta description`);
        }
        for (const [name, actual, expected] of checks) {
          if (actual !== expected) {
            failures.push(
              `${relativePath} ${name}: ${String(actual)} !== ${String(expected)}`,
            );
          }
        }
        const pageBlocks = jsonLdBlocks(html)
          .map((block) => JSON.parse(block) as Record<string, unknown>)
          .filter((block) => pageTypesWithUrl.has(String(block["@type"])));
        if (pageBlocks.length === 0) {
          failures.push(`${relativePath} has no page JSON-LD`);
        }
        for (const block of pageBlocks) {
          if (block.url !== url) {
            failures.push(
              `${relativePath} JSON-LD url: ${String(block.url)} !== ${url}`,
            );
          }
          if (block.description !== description) {
            failures.push(
              `${relativePath} JSON-LD description differs from meta`,
            );
          }
        }
      }
      expect(failures).toEqual([]);
    });

    it("renders the author, heading image, Person JSON-LD, og:image, and both consultation links on an article with an author", () => {
      const detail = readSiteFile("blog/fictional-author-blog/index.html");
      expect(detail).toContain(
        'og:image" content="https://uminoseisaku.com/img/umino-social-card.png"',
      );
      expect(detail).toMatch(
        /<figure class="article-image">\s*<img src="\/img\/umino-social-card\.png" alt="架空の見本の画像"/,
      );
      const byline =
        detail.match(/<p class="article-byline">[\s\S]*?<\/p>/)?.[0] ?? "";
      expect(byline).toContain("志方裕美");
      expect(byline).toContain("代表取締役");
      const articleAuthors = jsonLdBlocks(detail)
        .map((block) => JSON.parse(block) as Record<string, unknown>)
        .filter((block) => block["@type"] === "Article")
        .map((block) => block.author);
      expect(articleAuthors).toEqual([
        { "@type": "Person", name: "志方裕美", jobTitle: "代表取締役" },
      ]);
      expect(detail).toMatch(
        /<aside[^>]*class="article-consultation"[\s\S]*?<\/aside>/,
      );
      expect(detail).toMatch(
        /<a[^>]*href="\/#services"[^>]*data-cta-id="article_advisory_services"/,
      );
      expect(detail).toMatch(
        /<a[^>]*href="https:\/\/calendar\.app\.google\/ToZgJyJXy7GNN57M6"[^>]*data-cta-id="article_consultation_booking"/,
      );
    });

    it("omits the author link while the self-introduction article is not published", () => {
      expect(
        existsSync(resolve(siteRoot, "blog/hiromi-shikata/index.html")),
      ).toBe(false);
      const detail = readSiteFile("blog/fictional-author-blog/index.html");
      expect(detail).not.toContain('href="/blog/hiromi-shikata/"');
      const byline =
        detail.match(/<p class="article-byline">[\s\S]*?<\/p>/)?.[0] ?? "";
      expect(byline).not.toContain("<a");
    });

    it("leaves articles without an author or image free of the author markup and keeps the default social image", () => {
      for (const path of [
        "blog/fictional-sample-blog/index.html",
        "works/fictional-sample-work/index.html",
        "news/fictional-sample-news/index.html",
      ]) {
        const html = readSiteFile(path);
        expect(html, path).not.toContain('<p class="article-byline">');
        expect(html, path).not.toContain('<aside class="article-consultation"');
        expect(html, path).not.toContain('<figure class="article-image">');
        expect(html, path).toContain(
          'og:image" content="https://uminoseisaku.com/img/umino-social-card.png"',
        );
        const articleAuthors = jsonLdBlocks(html)
          .map((block) => JSON.parse(block) as Record<string, unknown>)
          .filter((block) => block["@type"] === "Article")
          .map((block) => block.author);
        for (const author of articleAuthors) {
          expect(author, path).toMatchObject({ "@type": "Organization" });
        }
      }
    });
  },
);
