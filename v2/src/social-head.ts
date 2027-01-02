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
}): Record<string, string> {
  const image = absoluteUrl(input.imagePath ?? DEFAULT_SOCIAL_IMAGE_PATH);
  return {
    "og:title": input.title,
    "og:description": input.description,
    "og:url": input.url,
    "og:type": input.type,
    "og:image": image,
    "og:site_name": "海野制作株式会社",
    "og:locale": "ja_JP",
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
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: input.name,
    description: input.description,
    url: input.url,
    inLanguage: "ja",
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
  imagePath?: string;
  person?: { name: string; title: string; profilePath?: string };
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": input.kind,
    headline: input.headline,
    description: input.description,
    url: input.url,
    datePublished: `${input.publishDate}T00:00:00+09:00`,
    mainEntityOfPage: input.url,
    image: absoluteUrl(input.imagePath ?? DEFAULT_SOCIAL_IMAGE_PATH),
    author: input.person
      ? {
          "@type": "Person",
          name: input.person.name,
          jobTitle: input.person.title,
          ...(input.person.profilePath
            ? { url: absoluteUrl(input.person.profilePath) }
            : {}),
        }
      : organization,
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
