import { getCollection } from "astro:content";
import { articleRoute, publicArticlesOn } from "../article-collection";
import { articlePagesEnabled, ARTICLES_ENABLED_ENV } from "../article-flag";
import { buildRssXml } from "../article-feed";
import { articleLanguage } from "../article-schema";
import { absoluteUrl } from "../site-origin";

type ArticleFeedEntry = {
  id: string;
  data: {
    title: string;
    summary: string;
    publishDate: string;
    lang?: "ja" | "en";
  };
};

export async function GET() {
  const now = new Date();
  const enabled = articlePagesEnabled(process.env[ARTICLES_ENABLED_ENV]);
  const works = enabled
    ? publicArticlesOn(
        (await getCollection("works")) as ArticleFeedEntry[],
        now,
      )
    : ([] as ArticleFeedEntry[]);
  const news = enabled
    ? publicArticlesOn(
        (await getCollection("news")) as ArticleFeedEntry[],
        now,
      ).filter((article) => articleLanguage(article.data) === "ja")
    : ([] as ArticleFeedEntry[]);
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
