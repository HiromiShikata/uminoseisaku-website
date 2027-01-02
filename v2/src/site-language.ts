export const SITE_LANGUAGES = [
  {
    code: "ja",
    htmlLang: "ja",
    hreflang: "ja",
    urlPrefix: null,
    menuName: "日本語",
    ogLocale: "ja_JP",
  },
  {
    code: "en",
    htmlLang: "en",
    hreflang: "en",
    urlPrefix: "/en",
    menuName: "English",
    ogLocale: "en_US",
  },
  {
    code: "es",
    htmlLang: "es",
    hreflang: "es",
    urlPrefix: "/es",
    menuName: "Español",
    ogLocale: "es_ES",
  },
  {
    code: "th",
    htmlLang: "th",
    hreflang: "th",
    urlPrefix: "/th",
    menuName: "ไทย",
    ogLocale: "th_TH",
  },
  {
    code: "vi",
    htmlLang: "vi",
    hreflang: "vi",
    urlPrefix: "/vi",
    menuName: "Tiếng Việt",
    ogLocale: "vi_VN",
  },
  {
    code: "fil",
    htmlLang: "fil",
    hreflang: "tl",
    urlPrefix: "/fil",
    menuName: "Filipino",
    ogLocale: "tl_PH",
  },
  {
    code: "jam",
    htmlLang: "jam",
    hreflang: "jam",
    urlPrefix: "/jam",
    menuName: "Patwa",
    ogLocale: null,
  },
  {
    code: "ms",
    htmlLang: "ms",
    hreflang: "ms",
    urlPrefix: "/ms",
    menuName: "Bahasa Melayu",
    ogLocale: "ms_MY",
  },
  {
    code: "de",
    htmlLang: "de",
    hreflang: "de",
    urlPrefix: "/de",
    menuName: "Deutsch",
    ogLocale: "de_DE",
  },
  {
    code: "fr",
    htmlLang: "fr",
    hreflang: "fr",
    urlPrefix: "/fr",
    menuName: "Français",
    ogLocale: "fr_FR",
  },
  {
    code: "el",
    htmlLang: "el",
    hreflang: "el",
    urlPrefix: "/el",
    menuName: "Ελληνικά",
    ogLocale: "el_GR",
  },
  {
    code: "ru",
    htmlLang: "ru",
    hreflang: "ru",
    urlPrefix: "/ru",
    menuName: "Русский",
    ogLocale: "ru_RU",
  },
] as const;

export type SiteLanguage = (typeof SITE_LANGUAGES)[number];
export type SiteLanguageCode = SiteLanguage["code"];
export type TranslationLanguageCode = Exclude<SiteLanguageCode, "ja">;

export const TRANSLATION_LANGUAGE_CODES: readonly TranslationLanguageCode[] =
  SITE_LANGUAGES.flatMap((language) =>
    language.code === "ja" ? [] : [language.code],
  );

export function localizedPath(
  japanesePath: string,
  language: SiteLanguageCode,
): string {
  const urlPrefix = SITE_LANGUAGES.find(
    (candidate) => candidate.code === language,
  )?.urlPrefix;
  return urlPrefix ? `${urlPrefix}${japanesePath}` : japanesePath;
}

export function splitLanguagePath(path: string): {
  language: SiteLanguageCode;
  japanesePath: string;
} {
  for (const language of SITE_LANGUAGES) {
    const urlPrefix = language.urlPrefix;
    if (urlPrefix === null) continue;
    if (path === urlPrefix)
      return { language: language.code, japanesePath: "/" };
    if (path.startsWith(`${urlPrefix}/`)) {
      return {
        language: language.code,
        japanesePath: path.slice(urlPrefix.length),
      };
    }
  }
  return { language: "ja", japanesePath: path };
}
