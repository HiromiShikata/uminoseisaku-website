import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { languageSwitcherLinks } from "./LanguageSwitcher.fixtures";

describe("LanguageSwitcher", () => {
  it("renders a closed details disclosure with the current language name in the summary", () => {
    const markup = renderToStaticMarkup(
      <LanguageSwitcher
        currentLanguage={{ menuName: "Русский", htmlLang: "ru" }}
        links={languageSwitcherLinks("ru")}
      />,
    );
    expect(markup).toContain("<details");
    expect(markup).not.toMatch(/<details[^>]*\sopen/);
    expect(markup).toMatch(/<summary[^>]*>[\s\S]*Русский[\s\S]*<\/summary>/);
  });

  it("lists every language in the given order with its own name", () => {
    const markup = renderToStaticMarkup(
      <LanguageSwitcher
        currentLanguage={{ menuName: "日本語", htmlLang: "ja" }}
        links={languageSwitcherLinks("ja")}
      />,
    );
    const names = [
      "日本語",
      "English",
      "Español",
      "ไทย",
      "Tiếng Việt",
      "Filipino",
      "Patwa",
      "Bahasa Melayu",
      "Deutsch",
      "Français",
      "Ελληνικά",
      "Русский",
    ];
    const positions = names.map((name) => markup.indexOf(`>${name}</a>`));
    positions.forEach((position) => expect(position).toBeGreaterThan(-1));
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("gives each link its lang and hreflang, with Filipino using hreflang tl", () => {
    const markup = renderToStaticMarkup(
      <LanguageSwitcher
        currentLanguage={{ menuName: "日本語", htmlLang: "ja" }}
        links={languageSwitcherLinks("ja")}
      />,
    );
    expect(markup).toContain('lang="fil"');
    expect(markup).toContain('hreflang="tl"');
    expect(markup).toContain('href="/fil/"');
    expect(markup).toContain('lang="ja"');
    expect(markup).toContain('hreflang="ja"');
  });

  it("marks only the current language link with aria-current", () => {
    const markup = renderToStaticMarkup(
      <LanguageSwitcher
        currentLanguage={{ menuName: "Русский", htmlLang: "ru" }}
        links={languageSwitcherLinks("ru")}
      />,
    );
    expect(markup.match(/aria-current="true"/g)?.length).toBe(1);
    expect(markup).toMatch(/aria-current="true"[^>]*>Русский<\/a>/);
  });

  it("renders the globe icon as decorative inline SVG and no script", () => {
    const markup = renderToStaticMarkup(
      <LanguageSwitcher
        currentLanguage={{ menuName: "日本語", htmlLang: "ja" }}
        links={languageSwitcherLinks("ja")}
      />,
    );
    expect(markup).toMatch(/<svg[^>]*aria-hidden="true"/);
    expect(markup).not.toContain("<script");
  });
});
