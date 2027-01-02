import { getCollection } from "astro:content";
import { articleRoute, publicArticlesOn } from "../article-collection";
import { articlePagesEnabled, ARTICLES_ENABLED_ENV } from "../article-flag";
import { buildRssXml } from "../article-feed";
import { absoluteUrl } from "../site-origin";

type ArticleFeedEntry = {
  id: string;
  data: { title: string; summary: string; publishDate: string };
};

const kinds = ["works", "news", "press", "blog"] as const;

export async function GET() {
  const now = new Date();
  const enabled = articlePagesEnabled(process.env[ARTICLES_ENABLED_ENV]);
  const collections = {
    works: (await getCollection("works")) as ArticleFeedEntry[],
    news: (await getCollection("news")) as ArticleFeedEntry[],
    press: (await getCollection("press")) as ArticleFeedEntry[],
    blog: (await getCollection("blog")) as ArticleFeedEntry[],
  };
  const items = kinds.flatMap((kind) =>
    enabled
      ? publicArticlesOn(collections[kind], now).map((article) => ({
          title: article.data.title,
          description: article.data.summary,
          publishDate: article.data.publishDate,
          url: absoluteUrl(articleRoute(kind, article.id)),
        }))
      : [],
  );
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
