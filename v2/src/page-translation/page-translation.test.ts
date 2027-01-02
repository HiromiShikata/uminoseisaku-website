/**
 * @vitest-environment node
 */
import { describe, expect, it } from "vitest";
import {
  buildAlternateLinks,
  extractSourceTexts,
  localizeJapanesePage,
  translateJapanesePage,
  type PageLanguage,
  type TranslationEntry,
} from "./page-translation";

const SITE = "https://uminoseisaku.com";
const JA: PageLanguage = {
  code: "ja",
  htmlLang: "ja",
  hreflang: "ja",
  urlPrefix: null,
  ogLocale: "ja_JP",
};
const EN: PageLanguage = {
  code: "en",
  htmlLang: "en",
  hreflang: "en",
  urlPrefix: "/en",
  ogLocale: "en_US",
};
const JAM: PageLanguage = {
  code: "jam",
  htmlLang: "jam",
  hreflang: "jam",
  urlPrefix: "/jam",
  ogLocale: null,
};
const SWITCHER = '<nav class="switch"><a href="/">日本語</a></nav>';

const PAGE = `<!doctype html>
<html lang="ja"><head>
<meta charset="utf-8">
<title>会社案内</title>
<meta name="description" content="説明文です">
<meta property="og:locale" content="ja_JP">
<meta property="og:url" content="${SITE}/about.html">
<link rel="canonical" href="${SITE}/about.html">
<link rel="alternate" hreflang="ja" href="${SITE}/about.html">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"会社案内","url":"${SITE}/about.html","inLanguage":"ja"}</script>
<style>body{color:red}</style>
</head><body>
<div data-language-switcher></div>
<h1>会社案内</h1>
<p>詳しくは<a href="/cases/">事例</a>と<a href="/about.html">こちら</a>です</p>
<p>原文 <b>太字</b>です</p>
<p><a href="/about.html" hreflang="ja">言語</a> <a href="/logo.png">図</a></p>
<div data-translation="skip"><p>残す</p></div>
<img src="/logo.png" alt="ロゴ">
</body></html>`;

const DICTIONARY: TranslationEntry[] = [
  { sourceText: "会社案内", translation: "About Us" },
  { sourceText: "説明文です", translation: "Description." },
  {
    sourceText: "詳しくは<1>事例</1>と<2>こちら</2>です",
    translation: "Details: <1>cases</1> and <2>here</2>.",
  },
  { sourceText: "原文 <1>太字</1>です", translation: "Original <1>bold</1>." },
  {
    sourceText: "<1>言語</1> <2>図</2>",
    translation: "<1>Language</1> <2>Figure</2>",
  },
  { sourceText: "ロゴ", translation: "Logo" },
];

const TRANSLATED_PATHS: ReadonlySet<string> = new Set([
  "/",
  "/about.html",
  "/cases/",
]);

function translate(dictionary: TranslationEntry[] = DICTIONARY, html = PAGE) {
  return translateJapanesePage({
    html,
    siteOrigin: SITE,
    japanesePath: "/about.html",
    language: EN,
    dictionary,
    translatedPaths: TRANSLATED_PATHS,
    versions: [JA, EN],
    switcherMarkup: SWITCHER,
  });
}

describe("translateJapanesePage", () => {
  it("translates every text and writes the language's own head and alternates", () => {
    const result = translate();
    expect(result.outcome).toBe("complete");
    if (result.outcome !== "complete") return;
    const out = result.html;
    expect(out.startsWith("<!doctype html>")).toBe(true);
    expect(out).toContain('<html lang="en">');
    expect(out).toContain("<title>About Us</title>");
    expect(out).toContain('<meta name="description" content="Description.">');
    expect(out).toContain(
      `<link rel="canonical" href="${SITE}/en/about.html">`,
    );
    expect(out).toContain(
      `<meta property="og:url" content="${SITE}/en/about.html">`,
    );
    expect(out).toContain('<meta property="og:locale" content="en_US">');
    expect(out).not.toContain("ja_JP");
    expect(out).toContain(
      `<link rel="alternate" hreflang="ja" href="${SITE}/about.html">`,
    );
    expect(out).toContain(
      `<link rel="alternate" hreflang="en" href="${SITE}/en/about.html">`,
    );
    expect(out).toContain(
      `<link rel="alternate" hreflang="x-default" href="${SITE}/en/about.html">`,
    );
    expect(out.match(/rel="alternate" hreflang=/g)).toHaveLength(3);
    expect(out).toContain('"name": "About Us"');
    expect(out).toContain('"inLanguage": "en"');
    expect(out).toContain(`"url": "${SITE}/en/about.html"`);
    expect(out).toContain('"@type": "WebPage"');
  });

  it("keeps inline elements with their original attributes and rewrites only internal anchors", () => {
    const result = translate();
    if (result.outcome !== "complete") throw new Error("expected complete");
    const out = result.html;
    expect(out).toContain(
      '<p>Details: <a href="/en/cases/">cases</a> and <a href="/en/about.html">here</a>.</p>',
    );
    expect(out).toContain("<p>Original <b>bold</b>.</p>");
    expect(out).toContain('<a href="/about.html" hreflang="ja">Language</a>');
    expect(out).toContain('<a href="/logo.png">Figure</a>');
    expect(out).toContain('<img src="/logo.png" alt="Logo">');
  });

  it("leaves data-translation skip subtrees, script and style bodies as they are", () => {
    const result = translate();
    if (result.outcome !== "complete") throw new Error("expected complete");
    expect(result.html).toContain(
      '<div data-translation="skip"><p>残す</p></div>',
    );
    expect(result.html).toContain("<style>body{color:red}</style>");
  });

  it("replaces the language switcher with the given markup", () => {
    const result = translate();
    if (result.outcome !== "complete") throw new Error("expected complete");
    expect(result.html).toContain(SWITCHER);
    expect(result.html).not.toContain("data-language-switcher");
  });

  it("reports every Japanese source text that has no translation and emits no page", () => {
    const result = translate(
      DICTIONARY.filter(
        (entry) =>
          entry.sourceText !== "ロゴ" && entry.sourceText !== "会社案内",
      ),
    );
    expect(result).toEqual({
      outcome: "incomplete",
      missingSourceTexts: ["会社案内", "ロゴ"],
    });
  });

  it("cannot inject elements or attributes through a translation", () => {
    const result = translate([
      ...DICTIONARY.filter(
        (entry) =>
          entry.sourceText !== "ロゴ" &&
          entry.sourceText !== "原文 <1>太字</1>です",
      ),
      { sourceText: "ロゴ", translation: '"><img src=x onerror=alert(1)>' },
      {
        sourceText: "原文 <1>太字</1>です",
        translation: "<script>alert(1)</script> <1>b</1>",
      },
    ]);
    if (result.outcome !== "complete") throw new Error("expected complete");
    expect(result.html).not.toContain("<img src=x");
    expect(result.html).toContain(
      'alt="&quot;&gt;&lt;img src=x onerror=alert(1)&gt;"',
    );
    expect(result.html).not.toContain("<script>alert");
    expect(result.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });

  it("escapes a translated JSON-LD string so it cannot close the script element", () => {
    const result = translate([
      ...DICTIONARY.filter((entry) => entry.sourceText !== "会社案内"),
      {
        sourceText: "会社案内",
        translation: "</script><script>alert(1)</script>",
      },
    ]);
    if (result.outcome !== "complete") throw new Error("expected complete");
    expect(result.html).not.toContain("</script><script>alert(1)");
    expect(result.html).toContain("\\u003c/script\\u003e");
  });

  it("uses the URL prefix of a language without a locale and omits og:locale", () => {
    const result = translateJapanesePage({
      html: PAGE,
      siteOrigin: SITE,
      japanesePath: "/about.html",
      language: JAM,
      dictionary: DICTIONARY,
      translatedPaths: TRANSLATED_PATHS,
      versions: [JA, EN],
      switcherMarkup: SWITCHER,
    });
    if (result.outcome !== "complete") throw new Error("expected complete");
    expect(result.html).toContain(
      `<link rel="canonical" href="${SITE}/jam/about.html">`,
    );
    expect(result.html).not.toContain("og:locale");
    expect(result.html).toContain(
      `<link rel="alternate" hreflang="jam" href="${SITE}/jam/about.html">`,
    );
  });
});

describe("localizeJapanesePage", () => {
  it("adds alternates and the switcher, and keeps the rest of the page content", () => {
    const out = localizeJapanesePage({
      html: PAGE,
      siteOrigin: SITE,
      japanesePath: "/about.html",
      versions: [JA, EN],
      switcherMarkup: SWITCHER,
    });
    expect(out).toContain('<html lang="ja">');
    expect(out).toContain(
      `<link rel="alternate" hreflang="ja" href="${SITE}/about.html">`,
    );
    expect(out).toContain(
      `<link rel="alternate" hreflang="x-default" href="${SITE}/en/about.html">`,
    );
    expect(out).toContain(SWITCHER);
    expect(out).toContain(
      '<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"会社案内","url":"https://uminoseisaku.com/about.html","inLanguage":"ja"}</script>',
    );
    expect(out).toContain("<style>body{color:red}</style>");
    expect(out).toContain(
      '<p>詳しくは<a href="/cases/">事例</a>と<a href="/about.html">こちら</a>です</p>',
    );
  });
});

describe("buildAlternateLinks", () => {
  it.each([
    {
      name: "lists every version and x-default pointing to English",
      versions: [JA, EN, JAM],
      expected: [
        { hreflang: "ja", href: `${SITE}/about.html` },
        { hreflang: "en", href: `${SITE}/en/about.html` },
        { hreflang: "jam", href: `${SITE}/jam/about.html` },
        { hreflang: "x-default", href: `${SITE}/en/about.html` },
      ],
    },
  ])("$name", ({ versions, expected }) => {
    expect(
      buildAlternateLinks({
        siteOrigin: SITE,
        japanesePath: "/about.html",
        versions,
      }),
    ).toEqual(expected);
  });

  it("throws when the English version is missing", () => {
    expect(() =>
      buildAlternateLinks({
        siteOrigin: SITE,
        japanesePath: "/about.html",
        versions: [JA],
      }),
    ).toThrow("The English version is required for x-default.");
  });
});

describe("translateJapanesePage edge cases", () => {
  const JA_VERSION: PageLanguage = {
    code: "ja",
    htmlLang: "ja",
    hreflang: "ja",
    urlPrefix: null,
    ogLocale: "ja_JP",
  };
  const EN_VERSION: PageLanguage = {
    code: "en",
    htmlLang: "en",
    hreflang: "en",
    urlPrefix: "/en",
    ogLocale: "en_US",
  };
  const input = (
    html: string,
    dictionary: TranslationEntry[],
    language: PageLanguage = EN_VERSION,
  ) => ({
    html,
    siteOrigin: SITE,
    japanesePath: "/about.html",
    language,
    dictionary,
    translatedPaths: TRANSLATED_PATHS,
    versions: [JA_VERSION, EN_VERSION],
    switcherMarkup: SWITCHER,
  });

  it("reports a source split by a block child as missing instead of moving text", () => {
    const result = translateJapanesePage(
      input(
        '<html lang="ja"><head></head><body><div>前<p>中</p>後</div></body></html>',
        [
          { sourceText: "前 後", translation: "Before After" },
          { sourceText: "中", translation: "Middle" },
        ],
      ),
    );
    expect(result).toEqual({
      outcome: "incomplete",
      missingSourceTexts: ["前 後"],
    });
  });

  it("reports an invalid JSON-LD script with Japanese as missing when it has no translation", () => {
    const result = translateJapanesePage(
      input(
        '<html lang="ja"><head><script type="application/ld+json">{"name":"会社"</script></head><body></body></html>',
        [],
      ),
    );
    expect(result).toEqual({
      outcome: "incomplete",
      missingSourceTexts: ['{"name":"会社"'],
    });
  });

  it("refuses to build a translated page for a language without a URL prefix", () => {
    expect(() =>
      translateJapanesePage(
        input('<html lang="ja"><head></head><body></body></html>', [], {
          ...EN_VERSION,
          urlPrefix: null,
        }),
      ),
    ).toThrow("A translated page needs a URL prefix for its language.");
  });
});

describe("extractSourceTexts for JSON-LD", () => {
  it.each([
    {
      name: "keeps an invalid JSON-LD script that contains Japanese as one source",
      html: '<head><script type="application/ld+json">{"name":"会社"</script></head>',
      expected: ['{"name":"会社"'],
    },
    {
      name: "drops an invalid JSON-LD script without Japanese",
      html: '<head><script type="application/ld+json">{"name":"x"</script></head>',
      expected: [],
    },
  ])("$name", ({ html, expected }) => {
    expect(extractSourceTexts(html)).toEqual(expected);
  });
});
