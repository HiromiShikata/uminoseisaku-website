import { describe, expect, it } from "vitest";
import { sitemapUrlsFromPages, sitemapXml } from "../sitemap-build.mjs";

const origin = "https://uminoseisaku.com";

describe("sitemapUrlsFromPages", () => {
  it.each([
    {
      name: "maps root and nested index pages",
      pages: [
        { relativePath: "index.html", html: "<html></html>" },
        { relativePath: "works/index.html", html: "<html></html>" },
        { relativePath: "a/b/index.html", html: "<html></html>" },
      ],
      expected: [`${origin}/`, `${origin}/a/b/`, `${origin}/works/`],
    },
    {
      name: "maps ordinary html pages",
      pages: [{ relativePath: "about.html", html: "<html></html>" }],
      expected: [`${origin}/about.html`],
    },
    {
      name: "excludes pages outside the indexable set",
      pages: [
        { relativePath: "private/index.html", html: "<html></html>" },
        { relativePath: "storybook/index.html", html: "<html></html>" },
        {
          relativePath: "guide/ai/index.html",
          html: '<meta name="robots" content="noindex, nofollow">',
        },
        {
          relativePath: "redirect.html",
          html: '<meta http-equiv="refresh" content="0;url=/about/">',
        },
        {
          relativePath: "works/index.html",
          html: '<div data-article-list-state="empty"></div>',
        },
        { relativePath: "google8ac6c2c5c02c79f8.html", html: "<html></html>" },
        { relativePath: "thanks.html", html: "<html></html>" },
        { relativePath: "thanks/index.html", html: "<html></html>" },
        {
          relativePath: "expo2026/giveaway/thanks.html",
          html: "<html></html>",
        },
        { relativePath: "asset.txt", html: "not html" },
      ],
      expected: [],
    },
    {
      name: "keeps populated article lists",
      pages: [
        {
          relativePath: "news/index.html",
          html: '<div data-article-list-state="populated"></div>',
        },
      ],
      expected: [`${origin}/news/`],
    },
  ])("$name and sorts the absolute result", ({ pages, expected }) => {
    expect(sitemapUrlsFromPages(pages, origin)).toEqual(expected);
  });
});

describe("sitemapXml", () => {
  it("escapes locations and preserves the supplied order", () => {
    const xml = sitemapXml([
      `${origin}/news/?a=1&b=2`,
      `${origin}/works/<first>/`,
    ]);

    expect(xml).toContain(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    );
    expect(xml).toContain(`<loc>${origin}/news/?a=1&amp;b=2</loc>`);
    expect(xml).toContain(`<loc>${origin}/works/&lt;first&gt;/</loc>`);
    expect(xml.indexOf("news/?a=1")).toBeLessThan(xml.indexOf("works/"));
  });
});
