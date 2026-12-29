import { describe, expect, it } from "vitest";
import { buildRssXml, buildSitemapXml } from "./article-feed";
import { publicationStartInstant } from "./publication";

describe("buildRssXml", () => {
  it("escapes channel and item text, emits the JST-midnight pubDate and guid, and preserves item order", () => {
    const xml = buildRssXml({
      title: "A & B <channel>",
      description: 'Description "quoted" & plain',
      siteUrl: "https://uminoseisaku.com/",
      feedUrl: "https://uminoseisaku.com/rss.xml",
      items: [
        {
          title: "First & item",
          description: "First <description>",
          url: "https://uminoseisaku.com/news/first/?a=1&b=2",
          publishDate: "2026-03-02",
        },
        {
          title: "Second ' item",
          description: "Second > description",
          url: "https://uminoseisaku.com/works/second/",
          publishDate: "2026-03-03",
        },
      ],
    });

    expect(xml).toContain('<rss version="2.0">');
    expect(xml).toContain("A &amp; B &lt;channel&gt;");
    expect(xml).toContain("Description &quot;quoted&quot; &amp; plain");
    expect(xml).toContain("First &amp; item");
    expect(xml).toContain("First &lt;description&gt;");
    expect(xml).toContain("Second &apos; item");
    expect(xml).toContain(
      `<pubDate>${publicationStartInstant("2026-03-02").toUTCString()}</pubDate>`,
    );
    expect(xml).toContain(
      '<guid isPermaLink="true">https://uminoseisaku.com/news/first/?a=1&amp;b=2</guid>',
    );
    expect(xml.indexOf("First &amp; item")).toBeLessThan(
      xml.indexOf("Second &apos; item"),
    );
  });
});

describe("buildSitemapXml", () => {
  it("escapes locations and preserves the supplied order", () => {
    const xml = buildSitemapXml([
      "https://uminoseisaku.com/news/?a=1&b=2",
      "https://uminoseisaku.com/works/first/",
    ]);

    expect(xml).toContain(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    );
    expect(xml).toContain(
      "<loc>https://uminoseisaku.com/news/?a=1&amp;b=2</loc>",
    );
    expect(xml.indexOf("news/?a=1")).toBeLessThan(xml.indexOf("works/first"));
  });
});
