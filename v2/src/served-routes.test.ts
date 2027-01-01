import { describe, expect, it } from "vitest";
import {
  canonicalHrefFor,
  nestedArticleListPath,
  articleOutputPathsWhenDisabled,
  servedPathFor,
} from "../served-routes.mjs";

describe("served route helpers", () => {
  it.each([
    ["index.html", "/"],
    ["about/index.html", "/about/"],
    ["works/data-analysis/index.html", "/works/data-analysis/"],
    ["about.html", "/about.html"],
    ["works.html", "/works.html"],
  ])("maps %s to %s", (relativePath, expectedPath) => {
    expect(servedPathFor(relativePath)).toBe(expectedPath);
  });

  it.each([
    ["works.html", "works/index.html"],
    ["news.html", "news/index.html"],
    ["works/data-analysis.html", "works/data-analysis/index.html"],
    ["news/announcement.html", "news/announcement/index.html"],
    ["works/index.html", undefined],
    ["news/index.html", undefined],
    ["about.html", undefined],
    ["works/data/analysis.html", undefined],
  ])("returns the nested article path for %s", (relativePath, expectedPath) => {
    expect(nestedArticleListPath(relativePath)).toBe(expectedPath);
  });

  it.each([
    [
      '<link rel="canonical" href="https://uminoseisaku.com/works.html">',
      "https://uminoseisaku.com/works/",
      '<link rel="canonical" href="https://uminoseisaku.com/works/">',
    ],
    [
      "<html><head></head></html>",
      "https://uminoseisaku.com/",
      "<html><head></head></html>",
    ],
  ])(
    "rewrites the canonical href when present",
    (html, servedUrl, expectedHtml) => {
      expect(canonicalHrefFor(html, servedUrl)).toBe(expectedHtml);
    },
  );

  it("returns the article output paths removed when articles are disabled", () => {
    expect(articleOutputPathsWhenDisabled()).toEqual([
      "works",
      "news",
      "rss.xml",
      "img/umino-social-card.png",
      "img/umino-logo-ja.png",
    ]);
  });
});
