/**
 * @vitest-environment node
 */
import { describe, expect, it } from "vitest";
import { parse } from "parse5";
import { extractSourceTexts } from "./page-translation";
import { collectTextSources, japaneseJsonStrings } from "./source-texts";

function sourceTextsOf(html: string): string[] {
  return collectTextSources(parse(html)).map((source) => source.text);
}

describe("source text extraction", () => {
  it.each([
    {
      name: "numbers inline descendants in order and marks void ones",
      html: '<body><p>詳しくは<a href="/x" class="l">こちら<strong>ページ</strong></a>と<br>次へ</p></body>',
      expected: ["詳しくは<1>こちら<2>ページ</2></1>と<3/>次へ"],
    },
    {
      name: "collapses white space and trims",
      html: "<body><h1>\n   会社   案内\n</h1></body>",
      expected: ["会社 案内"],
    },
    {
      name: "leaves out a text-free inline run so its markup is not joined to the text",
      html: '<body><header><a href="/"><img src="/l.svg" alt=""></a><nav><a href="/t">技術</a></nav><a href="/c">相談する</a></header></body>',
      expected: ["<1>相談する</1>", "<1>技術</1>"],
    },
    {
      name: "does not take a wrapper of block elements as a source",
      html: "<body><div><p>一</p><p>二</p></div></body>",
      expected: ["一", "二"],
    },
    {
      name: "takes the direct text of an element that also has block children",
      html: "<body><li>前置き<ul><li>項目</li></ul></li></body>",
      expected: ["前置き", "項目"],
    },
    {
      name: "joins the runs of an element split by a block child with one space",
      html: "<body><div>前<p>中</p>後</div></body>",
      expected: ["前 後", "中"],
    },
    {
      name: "does not take an inline element with no text",
      html: '<body><p><img src="/a.png" alt=""></p></body>',
      expected: [],
    },
    {
      name: "excludes the subtree of data-translation skip",
      html: '<body><div data-translation="skip"><p>残す</p></div><p>訳す</p></body>',
      expected: ["訳す"],
    },
  ])("$name", ({ html, expected }) => {
    expect(sourceTextsOf(html)).toEqual(expected);
  });

  it("takes alt, title, aria-label, placeholder, button input values and title and meta texts", () => {
    const html = `<html><head><title>題名</title>
      <meta name="description" content="説明">
      <meta property="og:title" content="見出し">
      <meta name="twitter:card" content="summary">
      <meta name="keywords" content="除外">
      </head><body>
      <img src="/a.png" alt="画像">
      <input type="text" placeholder="入力">
      <input type="submit" value="送信">
      <a href="/b" title="題">リンク</a>
      </body></html>`;
    expect(sourceTextsOf(html)).toEqual(
      expect.arrayContaining([
        "題名",
        "説明",
        "見出し",
        "画像",
        "入力",
        "送信",
        "題",
      ]),
    );
    expect(sourceTextsOf(html)).not.toContain("除外");
  });

  it("takes only Japanese JSON-LD strings and never keys, @type or URLs", () => {
    const value = {
      "@type": "訳さない",
      name: "社名",
      url: "https://example.com/日本語",
      items: [{ "@type": "Thing", description: "説明文" }],
    };
    expect(japaneseJsonStrings(value)).toEqual(["社名", "説明文"]);
  });

  it("returns each distinct normalized source text of a page", () => {
    const html =
      "<html><head><title>題</title></head><body><p>本文</p><p>本文</p><p>Hello</p></body></html>";
    expect(extractSourceTexts(html)).toEqual(["題", "本文", "Hello"]);
  });
});
