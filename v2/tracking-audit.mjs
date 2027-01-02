import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { servedPathFor } from "./served-routes.mjs";
const ARTICLE_PAGE_PATTERN = /^(news|works|blog)\/[^/]+\/index\.html$/;
const NOINDEX_PATTERN = /<meta\s+name="robots"\s+content="[^"]*noindex/i;
const REDIRECT_PATTERN = /<meta\s+http-equiv="refresh"/i;
const SITE_VERIFICATION_PATTERN = /^\s*google-site-verification:/i;
const HTML_ELEMENT_PATTERN = /<html\b[^>]*>/i;
const GA4_SCRIPT_PATTERN = /<script\b[^>]*\bsrc="\/js\/ga4-init\.js"/i;
const ARTICLE_BODY_PATTERN = /\bdata-article-body\b/;

const htmlAttribute = (html, name) => {
  const element = html.match(HTML_ELEMENT_PATTERN)?.[0] ?? "";
  return (
    element.match(new RegExp(`\\s${name}="([^"]*)"`, "i"))?.[1]?.trim() ?? ""
  );
};

export function isProspectPage(relativePath, html, classifyPath) {
  const normalized = relativePath.split(sep).join("/");
  const classification = classifyPath(servedPathFor(normalized));
  if (classification.outcome !== "classified") return false;
  if (!classification.context.forProspectiveCustomers) return false;
  if (REDIRECT_PATTERN.test(html)) return false;
  return !NOINDEX_PATTERN.test(html);
}

export function isArticlePage(relativePath) {
  return ARTICLE_PAGE_PATTERN.test(relativePath.split(sep).join("/"));
}
export function auditPageHtml(relativePath, html, classifyPath) {
  const violations = [];
  const classification = classifyPath(
    servedPathFor(relativePath.split(sep).join("/")),
  );
  if (
    classification.outcome === "unclassified" &&
    !REDIRECT_PATTERN.test(html) &&
    !SITE_VERIFICATION_PATTERN.test(html)
  ) {
    violations.push({
      path: relativePath,
      problem:
        "page path is not classified in site-page.ts, so its measurement items cannot be checked",
    });
  }
  if (isProspectPage(relativePath, html, classifyPath)) {
    if (!GA4_SCRIPT_PATTERN.test(html)) {
      violations.push({
        path: relativePath,
        problem: "GA4 initialisation script /js/ga4-init.js is missing",
      });
    }
    if (htmlAttribute(html, "lang") === "") {
      violations.push({
        path: relativePath,
        problem: "html lang attribute is missing",
      });
    }
    if (htmlAttribute(html, "data-page-type") === "") {
      violations.push({
        path: relativePath,
        problem: "data-page-type is missing, so the page type is undecided",
      });
    }
  }
  if (isArticlePage(relativePath) && !ARTICLE_BODY_PATTERN.test(html)) {
    violations.push({
      path: relativePath,
      problem: "article read marker data-article-body is missing",
    });
  }
  return violations;
}

export async function listBuiltHtmlFiles(root) {
  const found = [];
  const walk = async (directory) => {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const fullPath = join(directory, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== "storybook") await walk(fullPath);
      } else if (entry.name.endsWith(".html")) {
        found.push(fullPath);
      }
    }
  };
  await walk(root);
  return found.sort();
}

export async function auditBuiltSite(root, classifyPath) {
  const violations = [];
  for (const fullPath of await listBuiltHtmlFiles(root)) {
    const relativePath = relative(root, fullPath).split(sep).join("/");
    violations.push(
      ...auditPageHtml(
        relativePath,
        await readFile(fullPath, "utf8"),
        classifyPath,
      ),
    );
  }
  return violations;
}
