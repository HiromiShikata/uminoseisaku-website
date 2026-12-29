import { getCollection } from "astro:content";
import { articleRoute, visibleArticles } from "../article-collection";
import { articlePagesEnabled, ARTICLES_ENABLED_ENV } from "../article-flag";
import { buildRssXml } from "../article-feed";
import { absoluteUrl } from "../site-origin";

export async function GET() {
  const now = new Date();
  const enabled = articlePagesEnabled(process.env[ARTICLES_ENABLED_ENV]);
  const works = visibleArticles(await getCollection("works"), now, enabled);
  const news = visibleArticles(await getCollection("news"), now, enabled);
  const items = [
    ...works.map((article) => ({
      title: article.data.title,
      description: article.data.summary,
      publishDate: article.data.publishDate,
      url: absoluteUrl(articleRoute("works", article.id)),
    })),
    ...news.map((article) => ({
      title: article.data.title,
      description: article.data.summary,
      publishDate: article.data.publishDate,
      url: absoluteUrl(articleRoute("news", article.id)),
    })),
  ];
  return new Response(
    buildRssXml({
      title: "海野制作株式会社",
      description: "海野制作株式会社の記事",
      siteUrl: absoluteUrl("/"),
      feedUrl: absoluteUrl("/rss.xml"),
      items,
    }),
    { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } },
  );
}
