import { publicationStartInstant } from "./publication";

const escapeXml = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

export function buildRssXml(input: {
  title: string;
  description: string;
  siteUrl: string;
  feedUrl: string;
  items: readonly {
    title: string;
    description: string;
    url: string;
    publishDate: string;
  }[];
}): string {
  const items = input.items
    .map(
      (item) =>
        `<item><title>${escapeXml(item.title)}</title><description>${escapeXml(item.description)}</description><link>${escapeXml(item.url)}</link><guid isPermaLink="true">${escapeXml(item.url)}</guid><pubDate>${publicationStartInstant(item.publishDate).toUTCString()}</pubDate></item>`,
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${escapeXml(input.title)}</title><description>${escapeXml(input.description)}</description><link>${escapeXml(input.siteUrl)}</link><atom:link xmlns:atom="http://www.w3.org/2005/Atom" href="${escapeXml(input.feedUrl)}" rel="self" type="application/rss+xml" />${items}</channel></rss>`;
}

export function buildSitemapXml(urls: readonly string[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<url><loc>${escapeXml(url)}</loc></url>`).join("")}</urlset>`;
}
