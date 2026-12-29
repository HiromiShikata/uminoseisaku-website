import { readdir, readFile, writeFile } from "node:fs/promises";
import { relative, resolve, sep } from "node:path";

const escapeXml = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

const servedUrl = (relativePath) => {
  if (relativePath === "index.html") return "/";
  if (relativePath.endsWith("/index.html")) {
    return `/${relativePath.slice(0, -"index.html".length)}`;
  }
  return `/${relativePath}`;
};

const isNoindex = (html) =>
  [...html.matchAll(/<meta\b[^>]*>/gi)].some((match) => {
    const tag = match[0];
    return (
      /\bname=["']robots["']/i.test(tag) &&
      /\bcontent=["'][^"']*\bnoindex\b/i.test(tag)
    );
  });

const isRedirect = (html) =>
  /<meta\b[^>]*\bhttp-equiv=["']refresh["']/i.test(html);

export function sitemapUrlsFromPages(pages, origin) {
  return pages
    .filter(({ relativePath, html }) => {
      const fileName = relativePath.split("/").at(-1) ?? "";
      return (
        relativePath.endsWith(".html") &&
        !relativePath.startsWith("private/") &&
        !relativePath.startsWith("storybook/") &&
        !/^google[0-9a-f]+\.html$/i.test(fileName) &&
        !/(^|\/)thanks(?:\/|\.html$)/i.test(relativePath) &&
        !isNoindex(html) &&
        !isRedirect(html) &&
        !/data-article-list-state=["']empty["']/i.test(html)
      );
    })
    .map(({ relativePath }) => `${origin}${servedUrl(relativePath)}`)
    .sort();
}

export function sitemapXml(urls) {
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<url><loc>${escapeXml(url)}</loc></url>`).join("")}</urlset>`;
}

async function htmlPagesUnder(directory, rootDirectory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const pages = [];
  for (const entry of entries) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      pages.push(...(await htmlPagesUnder(path, rootDirectory)));
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      pages.push({
        relativePath: relative(rootDirectory, path).split(sep).join("/"),
        html: await readFile(path, "utf8"),
      });
    }
  }
  return pages;
}

export async function writeSitemapFromBuild(outDir, origin) {
  const pages = await htmlPagesUnder(outDir, outDir);
  await writeFile(
    resolve(outDir, "sitemap.xml"),
    sitemapXml(sitemapUrlsFromPages(pages, origin)),
  );
}
