const SITE_ORIGIN = "https://uminoseisaku.com";

export function servedPathFor(relativePath) {
  if (relativePath === "index.html") return "/";
  if (relativePath.endsWith("/index.html")) {
    return `/${relativePath.slice(0, -"index.html".length)}`;
  }
  return `/${relativePath}`;
}

export function nestedArticleListPath(relativePath) {
  const match = /^(works|news)(?:\/([^/]+))?\.html$/.exec(relativePath);
  if (!match) return undefined;
  const [, kind, slug] = match;
  if (!slug) return `${kind}/index.html`;
  if (slug === "index") return undefined;
  return `${kind}/${slug}/index.html`;
}

export function articleOutputPathsWhenDisabled() {
  return ["works", "news", "rss.xml"];
}

export function canonicalHrefFor(html, servedUrl) {
  if (!servedUrl.startsWith(SITE_ORIGIN + "/")) return html;
  return html.replace(
    /(<link\s+[^>]*rel=["']canonical["'][^>]*href=["'])[^"']*(["'])/i,
    `$1${servedUrl}$2`,
  );
}
