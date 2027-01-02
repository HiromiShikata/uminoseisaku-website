import { absoluteUrl, SITE_ORIGIN } from "./site-origin";

export const DEFAULT_SOCIAL_IMAGE_PATH = "/img/umino-social-card.png";
export const ORGANIZATION_LOGO_PATH = "/img/umino-logo-ja.png";
const organization = { "@type": "Organization", name: "海野制作株式会社" };

export function socialTags(input: {
  title: string;
  description: string;
  url: string;
  type: "website" | "article";
  imagePath?: string;
  locale?: "ja_JP" | "en_US";
}): Record<string, string> {
  const image = absoluteUrl(input.imagePath ?? DEFAULT_SOCIAL_IMAGE_PATH);
  return {
    "og:title": input.title,
    "og:description": input.description,
    "og:url": input.url,
    "og:type": input.type,
    "og:image": image,
    "og:site_name": "海野制作株式会社",
    "og:locale": input.locale ?? "ja_JP",
    "twitter:card": "summary_large_image",
    "twitter:title": input.title,
    "twitter:description": input.description,
    "twitter:image": image,
  };
}

export function organizationJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "海野制作株式会社",
    url: SITE_ORIGIN,
    logo: absoluteUrl(ORGANIZATION_LOGO_PATH),
  };
}

export function websiteJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "海野制作株式会社",
    url: SITE_ORIGIN,
    inLanguage: "ja",
  };
}

export function webPageJsonLd(input: {
  name: string;
  description: string;
  url: string;
  inLanguage?: "ja" | "en";
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: input.name,
    description: input.description,
    url: input.url,
    inLanguage: input.inLanguage ?? "ja",
    isPartOf: { "@type": "WebSite", url: SITE_ORIGIN },
  };
}

export function jsonLdHtml(value: Record<string, unknown>): string {
  return JSON.stringify(value)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026");
}

export function articleJsonLd(input: {
  kind: "Article" | "NewsArticle";
  headline: string;
  description: string;
  url: string;
  publishDate: string;
  inLanguage?: "ja" | "en";
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": input.kind,
    headline: input.headline,
    description: input.description,
    url: input.url,
    datePublished: `${input.publishDate}T00:00:00+09:00`,
    ...(input.inLanguage ? { inLanguage: input.inLanguage } : {}),
    mainEntityOfPage: input.url,
    image: absoluteUrl(DEFAULT_SOCIAL_IMAGE_PATH),
    author: organization,
    publisher: {
      ...organization,
      url: SITE_ORIGIN,
      logo: absoluteUrl(ORGANIZATION_LOGO_PATH),
    },
  };
}

export function breadcrumbJsonLd(
  items: readonly { name: string; url: string }[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.url),
    })),
  };
}
