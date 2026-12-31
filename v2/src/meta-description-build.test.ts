import { describe, expect, it } from "vitest";
import {
  derivedDescriptionFromHtml,
  fillEmptyDescriptions,
} from "../meta-description-build.mjs";

describe("derivedDescriptionFromHtml", () => {
  it.each([
    {
      name: "joins heading lines written on separate source lines without a space",
      html: "<h1>AIエージェントの\n<wbr />\n導入を支援します。</h1>",
      expected: "AIエージェントの導入を支援します。",
    },
    {
      name: "uses the first heading that holds a full sentence",
      html: "<h1>会社概要</h1><h1>支援します。<wbr/>続き</h1><p>本文の長い文章です。二つ目。</p>",
      expected: "支援します。",
    },
    {
      name: "falls back to the first paragraph of at least 20 characters",
      html: "<p>短い</p><p>これは二十文字を超える本文の段落です。次の文。</p>",
      expected: "これは二十文字を超える本文の段落です。",
    },
    {
      name: "keeps the full paragraph when it has no sentence mark and is short of 120 characters",
      html: "<p>句点のない本文の段落がここにあり、二十文字を超えています</p>",
      expected: "句点のない本文の段落がここにあり、二十文字を超えています",
    },
    {
      name: "cuts a sentence longer than 120 characters",
      html: `<p>${"あ".repeat(130)}。</p>`,
      expected: "あ".repeat(120),
    },
    {
      name: "escapes quotes so the attribute stays valid",
      html: '<p>"引用"を含む本文の段落で、二十文字を超えます。</p>',
      expected: "&quot;引用&quot;を含む本文の段落で、二十文字を超えます。",
    },
  ])("$name", ({ html, expected }) => {
    expect(derivedDescriptionFromHtml(html)).toBe(expected);
  });

  it.each([
    {
      name: "uses the first heading text of level 1 or 2 when no sentence exists",
      html: "<h2>会社概要</h2><p>短い</p>",
      expected: "会社概要",
    },
  ])("$name", ({ html, expected }) => {
    expect(derivedDescriptionFromHtml(html)).toBe(expected);
  });

  it("derives from the first paragraph of the markdown the page renders", () => {
    expect(
      derivedDescriptionFromHtml(
        '<div id="md" src="/md/policy.md"></div>',
        () =>
          "# 見出し\n\n[当社](https://example.com)は、個人情報の取扱いを定めます。次の文。\n\n次の段落",
      ),
    ).toBe("当社は、個人情報の取扱いを定めます。");
  });

  it("falls back to the page title before the site name", () => {
    expect(
      derivedDescriptionFromHtml(
        "<title>プロジェクトのご支援 | UMINO Seisaku Inc.</title><p>短い</p>",
      ),
    ).toBe("プロジェクトのご支援");
  });

  it("throws when the page has no text at all", () => {
    expect(() => derivedDescriptionFromHtml("<p>短い</p>")).toThrow(
      "no text on the page",
    );
  });
});

describe("fillEmptyDescriptions", () => {
  it.each([
    {
      name: "fills the empty description, og:description and twitter:description",
      html: '<meta name="description" content><meta property="og:description" content=""><meta name="twitter:description" content><p>本文の段落で、二十文字を超える文章です。</p>',
      expected:
        '<meta name="description" content="本文の段落で、二十文字を超える文章です。"><meta property="og:description" content="本文の段落で、二十文字を超える文章です。"><meta name="twitter:description" content="本文の段落で、二十文字を超える文章です。"><p>本文の段落で、二十文字を超える文章です。</p>',
    },
    {
      name: "leaves a page with a description unchanged",
      html: '<meta name="description" content="既存の説明"><p>本文</p>',
      expected: '<meta name="description" content="既存の説明"><p>本文</p>',
    },
  ])("$name", ({ html, expected }) => {
    expect(fillEmptyDescriptions(html)).toBe(expected);
  });
});
