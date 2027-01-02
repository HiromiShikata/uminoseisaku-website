import {
  localizedPath,
  splitLanguagePath,
  type SiteLanguageCode,
  type TranslationLanguageCode,
} from "./site-language";

export const PAGE_TYPES = [
  "company",
  "service",
  "case",
  "technology",
  "news",
  "press-release",
  "blog",
] as const;

export type PageType = (typeof PAGE_TYPES)[number];

export type HandWrittenTranslation = {
  language: TranslationLanguageCode;
  path: string;
};

export type SitePage = {
  japanesePath: string;
  pageType: PageType;
  forProspectiveCustomers: boolean;
  handWrittenTranslations: readonly HandWrittenTranslation[];
};

export type PageClassification =
  | {
      outcome: "classified";
      page: SitePage;
      language: SiteLanguageCode;
      path: string;
    }
  | { outcome: "unclassified"; path: string };

function definePage(
  japanesePath: string,
  pageType: PageType,
  forProspectiveCustomers: boolean,
  handWrittenTranslations: readonly HandWrittenTranslation[] = [],
): SitePage {
  return {
    japanesePath,
    pageType,
    forProspectiveCustomers,
    handWrittenTranslations,
  };
}

export const SITE_PAGES: readonly SitePage[] = [
  definePage("/", "company", true),
  definePage("/about.html", "company", true),
  definePage("/data-analysis/", "service", true),
  definePage("/support.html", "service", true),
  definePage("/cases/", "case", true),
  definePage("/cases/[slug]", "case", true),
  definePage("/works/", "case", true),
  definePage("/works/[slug]", "case", true),
  definePage("/technologies/", "technology", true),
  definePage("/technologies/[slug]", "technology", true),
  definePage("/news/", "news", true),
  definePage("/news/[slug]", "news", true),
  definePage("/privacypolicy.html", "company", true, [
    { language: "en", path: "/privacypolicy-en.html" },
  ]),
  definePage("/privacypolicy-corporate-advisory.html", "company", true),
  definePage("/termsofservice.html", "company", true),
  definePage("/ai-shain/", "company", true),
  definePage("/ai-shain/[slug]", "company", true),
  definePage("/guide/ai/", "blog", true),
  definePage("/report/ai-agent-failures-2026/", "blog", true),
  definePage("/partner/", "company", false),
  definePage("/expo2026/", "company", false),
  definePage("/expo2026/book/", "company", false),
  definePage("/expo2026/giveaway/", "company", false),
  definePage("/expo2026/giveaway/[id]/", "company", false),
  definePage("/expo2026/giveaway/thanks.html", "company", false),
  definePage("/expo2026/it-support/", "company", false),
  definePage("/expo2026/letter/", "company", false),
  definePage("/private/ma/", "company", false),
  definePage("/ma/", "company", false),
  definePage("/md/[name]", "company", false),
  definePage("/termux-app/open/", "company", false),
  definePage(
    "/lp-preview/assets/umino-ai-agent-development-field-record.html",
    "service",
    false,
  ),
  definePage("/lp-preview/generative-ai/", "service", false),
  definePage("/lp-preview/system-development/", "service", false),
  definePage("/lp-preview/system-renewal/", "service", false),
  definePage("/lp-preview/thanks/consultation/", "company", false),
  definePage("/lp-preview/thanks/download/", "company", false),
  definePage("/guide/ai/guide-7k2f9.html", "blog", false),
  definePage("/guide/ai/thanks.html", "blog", false),
  definePage("/v2/", "company", false),
  definePage("/v2/support/", "company", false),
  definePage("/rss.xml", "news", false),
];

function pathPatternToRegExp(pattern: string): RegExp {
  const escaped = pattern
    .split(/(\[[a-zA-Z]+\])/)
    .map((part) =>
      /^\[[a-zA-Z]+\]$/.test(part)
        ? "[^/]+"
        : part.replace(/[.*+?^${}()|\\]/g, "\\$&"),
    )
    .join("");
  return new RegExp(`^${escaped}$`);
}

function pageOwning(japanesePath: string): SitePage | undefined {
  return SITE_PAGES.find((candidate) =>
    pathPatternToRegExp(candidate.japanesePath).test(japanesePath),
  );
}

export function pageVersionPath(
  sitePage: SitePage,
  language: SiteLanguageCode,
): string {
  const handWritten = sitePage.handWrittenTranslations.find(
    (translation) => translation.language === language,
  );
  return handWritten?.path ?? localizedPath(sitePage.japanesePath, language);
}

export function classifySitePath(path: string): PageClassification {
  for (const sitePage of SITE_PAGES) {
    const handWritten = sitePage.handWrittenTranslations.find(
      (translation) => translation.path === path,
    );
    if (handWritten) {
      return {
        outcome: "classified",
        page: sitePage,
        language: handWritten.language,
        path,
      };
    }
  }

  const { language, japanesePath } = splitLanguagePath(path);
  const sitePage = pageOwning(japanesePath);
  if (!sitePage) return { outcome: "unclassified", path };

  const hasHandWrittenVersion = sitePage.handWrittenTranslations.some(
    (translation) => translation.language === language,
  );
  if (language !== "ja" && hasHandWrittenVersion) {
    return { outcome: "unclassified", path };
  }
  return { outcome: "classified", page: sitePage, language, path };
}
