import { describe, expect, it } from "vitest";
import {
  SITE_LANGUAGES,
  TRANSLATION_LANGUAGE_CODES,
  localizedPath,
  splitLanguagePath,
} from "./site-language";

describe("SITE_LANGUAGES", () => {
  it("lists the 12 site languages in order with Japanese first", () => {
    expect(SITE_LANGUAGES.map((language) => language.code)).toEqual([
      "ja",
      "en",
      "es",
      "th",
      "vi",
      "fil",
      "jam",
      "ms",
      "de",
      "fr",
      "el",
      "ru",
    ]);
  });

  it("leaves the Japanese URL prefix empty and prefixes every other language with its code", () => {
    for (const language of SITE_LANGUAGES) {
      expect(language.urlPrefix).toBe(
        language.code === "ja" ? null : `/${language.code}`,
      );
    }
  });

  it("maps the html lang, hreflang, og:locale and menu name values from the site table", () => {
    const byCode = Object.fromEntries(
      SITE_LANGUAGES.map((language) => [language.code, language]),
    );
    expect(byCode.fil).toMatchObject({
      htmlLang: "fil",
      hreflang: "tl",
      ogLocale: "tl_PH",
      menuName: "Filipino",
    });
    expect(byCode.jam).toMatchObject({
      htmlLang: "jam",
      hreflang: "jam",
      ogLocale: null,
      menuName: "Patwa",
    });
    expect(byCode.ja).toMatchObject({
      htmlLang: "ja",
      hreflang: "ja",
      ogLocale: "ja_JP",
      menuName: "日本語",
    });
    expect(byCode.el).toMatchObject({
      htmlLang: "el",
      hreflang: "el",
      ogLocale: "el_GR",
      menuName: "Ελληνικά",
    });
  });

  it("lists the 11 translation languages without Japanese", () => {
    expect(TRANSLATION_LANGUAGE_CODES).toHaveLength(11);
    expect(TRANSLATION_LANGUAGE_CODES).not.toContain("ja");
  });
});

describe("localizedPath", () => {
  const cases: readonly {
    japanesePath: string;
    language: (typeof SITE_LANGUAGES)[number]["code"];
    expected: string;
  }[] = [
    { japanesePath: "/about.html", language: "ja", expected: "/about.html" },
    { japanesePath: "/about.html", language: "en", expected: "/en/about.html" },
    { japanesePath: "/", language: "fil", expected: "/fil/" },
    {
      japanesePath: "/cases/[slug]",
      language: "ru",
      expected: "/ru/cases/[slug]",
    },
  ];

  it.each(cases)(
    "returns $expected for $japanesePath in $language",
    ({ japanesePath, language, expected }) => {
      expect(localizedPath(japanesePath, language)).toBe(expected);
    },
  );
});

describe("splitLanguagePath", () => {
  const cases: readonly {
    path: string;
    language: (typeof SITE_LANGUAGES)[number]["code"];
    japanesePath: string;
  }[] = [
    { path: "/about.html", language: "ja", japanesePath: "/about.html" },
    { path: "/en/about.html", language: "en", japanesePath: "/about.html" },
    { path: "/en", language: "en", japanesePath: "/" },
    { path: "/ms/", language: "ms", japanesePath: "/" },
    {
      path: "/english/x.html",
      language: "ja",
      japanesePath: "/english/x.html",
    },
    { path: "/fil/news/[slug]", language: "fil", japanesePath: "/news/[slug]" },
  ];

  it.each(cases)(
    "splits $path into $language and $japanesePath",
    ({ path, language, japanesePath }) => {
      expect(splitLanguagePath(path)).toEqual({ language, japanesePath });
    },
  );

  it("restores every localized path to its Japanese path", () => {
    for (const language of SITE_LANGUAGES) {
      for (const japanesePath of ["/", "/about.html", "/cases/[slug]"]) {
        const path = localizedPath(japanesePath, language.code);
        expect(splitLanguagePath(path)).toEqual({
          language: language.code,
          japanesePath,
        });
      }
    }
  });
});
