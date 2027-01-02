import type { LanguageSwitcherLink } from "./LanguageSwitcher";

const languages = [
  { menuName: "日本語", htmlLang: "ja", hreflang: "ja", prefix: "" },
  { menuName: "English", htmlLang: "en", hreflang: "en", prefix: "/en" },
  { menuName: "Español", htmlLang: "es", hreflang: "es", prefix: "/es" },
  { menuName: "ไทย", htmlLang: "th", hreflang: "th", prefix: "/th" },
  { menuName: "Tiếng Việt", htmlLang: "vi", hreflang: "vi", prefix: "/vi" },
  { menuName: "Filipino", htmlLang: "fil", hreflang: "tl", prefix: "/fil" },
  { menuName: "Patwa", htmlLang: "jam", hreflang: "jam", prefix: "/jam" },
  { menuName: "Bahasa Melayu", htmlLang: "ms", hreflang: "ms", prefix: "/ms" },
  { menuName: "Deutsch", htmlLang: "de", hreflang: "de", prefix: "/de" },
  { menuName: "Français", htmlLang: "fr", hreflang: "fr", prefix: "/fr" },
  { menuName: "Ελληνικά", htmlLang: "el", hreflang: "el", prefix: "/el" },
  { menuName: "Русский", htmlLang: "ru", hreflang: "ru", prefix: "/ru" },
];

export function languageSwitcherLinks(
  currentHtmlLang: string,
): LanguageSwitcherLink[] {
  return languages.map((language) => ({
    menuName: language.menuName,
    htmlLang: language.htmlLang,
    hreflang: language.hreflang,
    href: `${language.prefix}/`,
    isCurrent: language.htmlLang === currentHtmlLang,
  }));
}
