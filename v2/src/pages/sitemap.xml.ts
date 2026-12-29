import { getCollection } from "astro:content";
import { articleRoute, publicArticlesOn } from "../article-collection";
import { buildSitemapXml } from "../article-feed";
import { absoluteUrl } from "../site-origin";

const staticSearchPages = [
  "/",
  "/about.html",
  "/data-analysis/",
  "/privacypolicy-corporate-advisory.html",
  "/privacypolicy-en.html",
  "/privacypolicy.html",
  "/support.html",
  "/termsofservice.html",
];

export async function GET() {
  const now = new Date();
  const works = publicArticlesOn(await getCollection("works"), now);
  const news = publicArticlesOn(await getCollection("news"), now);
  const urls = [
    ...staticSearchPages,
    ...(works.length > 0 ? ["/works/"] : []),
    ...(news.length > 0 ? ["/news/"] : []),
    ...works.map((article) => articleRoute("works", article.id)),
    ...news.map((article) => articleRoute("news", article.id)),
  ].map(absoluteUrl);
  return new Response(buildSitemapXml(urls), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
