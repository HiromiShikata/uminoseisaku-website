import { describe, expect, it } from "vitest";
import { articleJsonLd } from "./social-head";

const base = {
  kind: "Article" as const,
  headline: "A fictional headline",
  description: "A fictional description",
  url: "https://uminoseisaku.com/blog/fictional-blog/",
  publishDate: "2026-03-02",
};

describe("articleJsonLd with an author and an image", () => {
  it("keeps the organization author and default image when neither is given", () => {
    const value = articleJsonLd(base);
    expect(value.author).toMatchObject({ "@type": "Organization" });
    expect(value.image).toBe(
      "https://uminoseisaku.com/img/umino-social-card.png",
    );
  });

  it("puts the author as a Person and the article image", () => {
    const value = articleJsonLd({
      ...base,
      imagePath: "/img/fictional-blog/sample.png",
      person: {
        name: "架空の著者",
        title: "架空の肩書き",
        profilePath: "/blog/fictional-profile/",
      },
    });
    expect(value.author).toEqual({
      "@type": "Person",
      name: "架空の著者",
      jobTitle: "架空の肩書き",
      url: "https://uminoseisaku.com/blog/fictional-profile/",
    });
    expect(value.image).toBe(
      "https://uminoseisaku.com/img/fictional-blog/sample.png",
    );
  });
});
