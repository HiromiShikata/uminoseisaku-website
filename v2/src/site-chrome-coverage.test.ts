import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";

const repositoryRoot = resolve(__dirname, "..", "..");
const siteRoot = resolve(repositoryRoot, "_site");
const googleSearchConsoleVerificationFile = "google8ac6c2c5c02c79f8.html";
const markdownRedirectPages = readdirSync(resolve(repositoryRoot, "docs", "md"))
  .filter((fileName) => fileName.endsWith(".md"))
  .map((fileName) => `md/${fileName.slice(0, -".md".length)}.html`);
const excludedFromSiteChrome = new Set([
  ...markdownRedirectPages,
  googleSearchConsoleVerificationFile,
  "storybook/iframe.html",
  "storybook/index.html",
  "storybook/manifests/components.html",
  "termux-app/open/index.html",
  "v2/index.html",
  "v2/support/index.html",
]);
const excludedFromGa4 = new Set([
  googleSearchConsoleVerificationFile,
  "storybook/iframe.html",
  "storybook/index.html",
  "storybook/manifests/components.html",
  "termux-app/open/index.html",
]);

function builtHtmlPages(directory: string, prefix = ""): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
    const absolutePath = resolve(directory, entry.name);

    if (entry.isDirectory()) {
      return builtHtmlPages(absolutePath, relativePath);
    }
    return entry.isFile() && entry.name.endsWith(".html") ? [relativePath] : [];
  });
}

function pageOutput(relativePath: string): string {
  return readFileSync(resolve(siteRoot, relativePath), "utf8");
}

const builtPages = builtHtmlPages(siteRoot).sort();
const siteChromePages = builtPages.filter(
  (page) => !excludedFromSiteChrome.has(page),
);
const ga4Pages = builtPages.filter((page) => !excludedFromGa4.has(page));

describe("built site chrome coverage", () => {
  it.each(siteChromePages)(
    "has exactly one shared header and footer on %s",
    (page) => {
      const output = pageOutput(page);
      expect(output.match(/class="site-header"/g) ?? [], page).toHaveLength(
        page === "guide/ai/index.html" ? 0 : 1,
      );
      expect(output.match(/class="site-footer"/g), page).toHaveLength(1);
    },
  );

  it.each(ga4Pages)("has exactly one GA4 initializer on %s", (page) => {
    expect(pageOutput(page).match(/ga4-init/g), page).toHaveLength(1);
  });

  it("keeps the application page free of site navigation and footer links", () => {
    const document = new JSDOM(pageOutput("guide/ai/index.html")).window
      .document;
    expect(document.querySelectorAll("header nav, header a")).toHaveLength(0);
    expect(document.querySelectorAll("footer a")).toHaveLength(0);
  });
});
