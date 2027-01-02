const SITE_ORIGIN = "https://uminoseisaku.com";

export function servedPathFor(relativePath) {
  if (relativePath === "index.html") return "/";
  if (relativePath.endsWith("/index.html")) {
    return `/${relativePath.slice(0, -"index.html".length)}`;
  }
  return `/${relativePath}`;
}

export function nestedArticleListPath(relativePath) {
  const match = /^(works|news|press|blog)(?:\/([^/]+))?\.html$/.exec(
    relativePath,
  );
  if (!match) return undefined;
  const [, kind, slug] = match;
  if (!slug) return `${kind}/index.html`;
  if (slug === "index") return undefined;
  return `${kind}/${slug}/index.html`;
}

export function articleOutputPathsWhenDisabled() {
  return [
    "works",
    "news",
    "press",
    "blog",
    "rss.xml",
    "img/umino-social-card.png",
    "img/umino-logo-ja.png",
  ];
}

export function canonicalHrefFor(html, servedUrl) {
  if (!servedUrl.startsWith(SITE_ORIGIN + "/")) return html;
  const canonicalTag = html.match(
    /<link\b[^>]*\brel=["']canonical["'][^>]*>/i,
  )?.[0];
  const currentUrl = canonicalTag?.match(/\bhref=["']([^"']+)["']/i)?.[1];
  if (!currentUrl) return html;

  const canonicalHtml = html.replace(
    /(<link\s+[^>]*rel=["']canonical["'][^>]*href=["'])[^"']*(["'])/i,
    `$1${servedUrl}$2`,
  );
  const socialHtml = canonicalHtml.replace(/<meta\b[^>]*>/gi, (tag) => {
    if (!/\bproperty=["']og:url["']/i.test(tag)) return tag;
    return tag.replace(/(\bcontent=["'])[^"']*(["'])/i, `$1${servedUrl}$2`);
  });
  return socialHtml.replace(
    /(<script\b[^>]*type=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/gi,
    (_, opening, block, closing) =>
      `${opening}${block.replaceAll(currentUrl, servedUrl)}${closing}`,
  );
}
