import { describe, expect, it } from "vitest";
import { fillEmptyDescriptions } from "../meta-description-build.mjs";
import {
  PAGE_DESCRIPTIONS,
  pageDescriptionFor,
} from "../page-descriptions.mjs";

describe("fillEmptyDescriptions", () => {
  it.each([
    {
      name: "fills the empty description, og:description and twitter:description",
      html: '<meta name="description" content><meta property="og:description" content=""><meta name="twitter:description" content><p>本文</p>',
      expected:
        '<meta name="description" content="written text"><meta property="og:description" content="written text"><meta name="twitter:description" content="written text"><p>本文</p>',
    },
    {
      name: "fills the empty description in a WebPage JSON-LD block",
      html: '<script type="application/ld+json">{"@type":"WebPage","description":"","url":"https://uminoseisaku.com/"}</script>',
      expected:
        '<script type="application/ld+json">{"@type":"WebPage","description":"written text","url":"https://uminoseisaku.com/"}</script>',
    },
    {
      name: "escapes markup and quotes in the attribute and JSON-LD values",
      html: '<meta name="description" content=""><script type="application/ld+json">{"description":""}</script>',
      description: 'a"b<c>&d',
      expected:
        '<meta name="description" content="a&quot;b&lt;c&gt;&amp;d"><script type="application/ld+json">{"description":"a\\"b\\u003cc\\u003e\\u0026d"}</script>',
    },
  ])("$name", ({ html, description = "written text", expected }) => {
    expect(fillEmptyDescriptions(html, () => description)).toBe(expected);
  });

  it("leaves a page with its own description unchanged without asking for one", () => {
    const html = '<meta name="description" content="既存の説明"><p>本文</p>';
    expect(
      fillEmptyDescriptions(html, () => {
        throw new Error("must not be called");
      }),
    ).toBe(html);
  });

  it("does not ask for a description when the page has no empty description tag", () => {
    const html = "<p>redirect page</p>";
    expect(
      fillEmptyDescriptions(html, () => {
        throw new Error("must not be called");
      }),
    ).toBe(html);
  });
});

describe("pageDescriptionFor", () => {
  it.each([
    {
      servedPath: "/",
      expected:
        "ソフトウェアの設計・開発・運用、セキュリティ改善、AIエージェントの導入を支援します。",
    },
    { servedPath: "/about.html", expected: "海野制作株式会社の会社概要です。" },
    {
      servedPath: "/expo2026/giveaway/B0FNMMLH4J/",
      expected: "ご応募の受付は終了いたしました。",
    },
  ])("returns the written text for $servedPath", ({ servedPath, expected }) => {
    expect(pageDescriptionFor(servedPath)).toBe(expected);
  });

  it("throws for a served page that has no written description", () => {
    expect(() => pageDescriptionFor("/not-written.html")).toThrow(
      "no description is written for /not-written.html",
    );
  });

  it("holds no empty text for any page", () => {
    for (const [servedPath, description] of Object.entries(PAGE_DESCRIPTIONS)) {
      expect(description, servedPath).not.toBe("");
    }
  });
});
