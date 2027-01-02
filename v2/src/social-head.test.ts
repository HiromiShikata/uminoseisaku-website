import { describe, expect, it } from "vitest";
import {
  DEFAULT_SOCIAL_IMAGE_PATH,
  ORGANIZATION_LOGO_PATH,
  articleJsonLd,
  breadcrumbJsonLd,
  jsonLdHtml,
  organizationJsonLd,
  socialTags,
  webPageJsonLd,
  websiteJsonLd,
} from "./social-head";
import { SITE_ORIGIN } from "./site-origin";

describe("socialTags", () => {
  it("uses the approved social image and organization logo paths", () => {
    expect(DEFAULT_SOCIAL_IMAGE_PATH).toBe("/img/umino-social-card.png");
    expect(ORGANIZATION_LOGO_PATH).toBe("/img/umino-logo-ja.png");
  });

  it("returns the complete social metadata set with absolute image URLs", () => {
    const tags = socialTags({
      title: "Fictional title",
      description: "Fictional description",
      url: `${SITE_ORIGIN}/works/fictional/`,
      type: "article",
    });

    expect(Object.keys(tags).sort()).toEqual(
      [
        "og:description",
        "og:image",
        "og:locale",
        "og:site_name",
        "og:title",
        "og:type",
        "og:url",
        "twitter:card",
        "twitter:description",
        "twitter:image",
        "twitter:title",
      ].sort(),
    );
    expect(tags["og:image"]).toBe(`${SITE_ORIGIN}${DEFAULT_SOCIAL_IMAGE_PATH}`);
    expect(tags["twitter:image"].startsWith(SITE_ORIGIN)).toBe(true);
    expect(tags["og:type"]).toBe("article");
    expect(tags["og:site_name"]).toBe("海野制作株式会社");
    expect(tags["og:locale"]).toBe("ja_JP");
    expect(tags["twitter:card"]).toBe("summary_large_image");
  });

  it("overrides the social locale for English articles", () => {
    expect(
      socialTags({
        title: "Fictional English title",
        description: "Fictional English description",
        url: `${SITE_ORIGIN}/news/fictional-en/`,
        type: "article",
        locale: "en_US",
      })["og:locale"],
    ).toBe("en_US");
  });
});

describe("social JSON-LD builders", () => {
  it("builds organization and website structured data", () => {
    expect(organizationJsonLd()).toMatchObject({
      "@type": "Organization",
      name: "海野制作株式会社",
      url: SITE_ORIGIN,
      logo: `${SITE_ORIGIN}${ORGANIZATION_LOGO_PATH}`,
    });
    expect(websiteJsonLd()).toMatchObject({
      "@type": "WebSite",
      name: "海野制作株式会社",
      url: SITE_ORIGIN,
      inLanguage: "ja",
    });
  });

  it("builds article structured data with the publication offset form", () => {
    expect(
      articleJsonLd({
        kind: "NewsArticle",
        headline: "Fictional headline",
        description: "Fictional description",
        url: `${SITE_ORIGIN}/news/fictional/`,
        publishDate: "2026-03-02",
      }),
    ).toMatchObject({
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: "Fictional headline",
      description: "Fictional description",
      url: `${SITE_ORIGIN}/news/fictional/`,
      datePublished: "2026-03-02T00:00:00+09:00",
      mainEntityOfPage: `${SITE_ORIGIN}/news/fictional/`,
      image: `${SITE_ORIGIN}${DEFAULT_SOCIAL_IMAGE_PATH}`,
      author: { "@type": "Organization", name: "海野制作株式会社" },
      publisher: {
        "@type": "Organization",
        name: "海野制作株式会社",
        logo: `${SITE_ORIGIN}${ORGANIZATION_LOGO_PATH}`,
      },
    });

    expect(
      articleJsonLd({
        kind: "NewsArticle",
        headline: "Fictional English headline",
        description: "Fictional English description",
        url: `${SITE_ORIGIN}/news/fictional-en/`,
        publishDate: "2027-01-02",
        inLanguage: "en",
      }).inLanguage,
    ).toBe("en");

    expect(
      articleJsonLd({
        kind: "NewsArticle",
        headline: "Fictional headline",
        description: "Fictional description",
        url: `${SITE_ORIGIN}/news/fictional/`,
        publishDate: "2026-03-02",
      }),
    ).not.toHaveProperty("inLanguage");
  });

  it("builds an ordered breadcrumb list with absolute item URLs", () => {
    expect(
      breadcrumbJsonLd([
        { name: "Home", url: "/" },
        { name: "News", url: "/news/" },
      ]),
    ).toMatchObject({
      "@type": "BreadcrumbList",
      itemListElement: [
        { position: 1, name: "Home", item: SITE_ORIGIN + "/" },
        { position: 2, name: "News", item: SITE_ORIGIN + "/news/" },
      ],
    });
  });

  it("builds WebPage structured data linked to the WebSite", () => {
    expect(
      webPageJsonLd({
        name: "About",
        description: "About the company",
        url: `${SITE_ORIGIN}/about/`,
      }),
    ).toEqual({
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "About",
      description: "About the company",
      url: `${SITE_ORIGIN}/about/`,
      inLanguage: "ja",
      isPartOf: { "@type": "WebSite", url: SITE_ORIGIN },
    });

    expect(
      webPageJsonLd({
        name: "Fictional English page",
        description: "Fictional English description",
        url: `${SITE_ORIGIN}/news/fictional-en/`,
        inLanguage: "en",
      }).inLanguage,
    ).toBe("en");
  });

  it("escapes unsafe JSON-LD characters while preserving JSON values", () => {
    const value = { text: "<tag>&", nested: { value: ">" } };
    const html = jsonLdHtml(value);

    expect(html).toContain("\\u003ctag\\u003e\\u0026");
    expect(html).toContain("\\u003e");
    expect(JSON.parse(html)).toEqual(value);
  });
});
