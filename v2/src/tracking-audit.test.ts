import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { auditBuiltSite, auditPageHtml } from "../tracking-audit.mjs";
import { classifyPageContext } from "./page-context";

const classifyPath = (path: string) => classifyPageContext(path);

const page = (
  htmlAttributes: string,
  body: string,
  head = '<script type="module" src="/js/ga4-init.js"></script>',
) =>
  `<!doctype html><html ${htmlAttributes}><head>${head}</head><body>${body}</body></html>`;
const complete = page('lang="ja" data-page-type="news"', "<main></main>");
const noindex = (attributes: string) =>
  page(
    attributes,
    "<main></main>",
    '<meta name="robots" content="noindex,nofollow"><script type="module" src="/js/ga4-init.js"></script>',
  );

type Case = { name: string; path: string; html: string; problems: string[] };

describe("tracking audit of built HTML", () => {
  const cases: Case[] = [
    {
      name: "a complete prospect page passes",
      path: "about.html",
      html: complete,
      problems: [],
    },
    {
      name: "a prospect page without the GA4 script fails",
      path: "about.html",
      html: page('lang="ja" data-page-type="company"', "<main></main>", ""),
      problems: ["GA4 initialisation script /js/ga4-init.js is missing"],
    },
    {
      name: "a prospect page without html lang fails",
      path: "about.html",
      html: page('data-page-type="company"', "<main></main>"),
      problems: ["html lang attribute is missing"],
    },
    {
      name: "a prospect page without a page type fails",
      path: "about.html",
      html: page('lang="ja"', "<main></main>"),
      problems: ["data-page-type is missing, so the page type is undecided"],
    },
    {
      name: "a prospect page with an empty page type fails",
      path: "about.html",
      html: page('lang="ja" data-page-type=""', "<main></main>"),
      problems: ["data-page-type is missing, so the page type is undecided"],
    },
    {
      name: "a noindex prospect page is not audited",
      path: "about.html",
      html: noindex(""),
      problems: [],
    },
    {
      name: "a noindex page of a non-prospect route is not audited",
      path: "expo2026/index.html",
      html: noindex(""),
      problems: [],
    },
    {
      name: "a route classified as not for prospective customers is not audited, though it is not a listed prefix",
      path: "md/alpha/index.html",
      html: page("", "<main></main>", ""),
      problems: [],
    },
    {
      name: "a redirect page is not audited",
      path: "about.html",
      html: page(
        'lang="ja"',
        '<meta http-equiv="refresh" content="0;url=/">',
        '<script type="module" src="/js/ga4-init.js"></script>',
      ),
      problems: [],
    },
    {
      name: "a news article without the read marker fails",
      path: "news/spring/index.html",
      html: complete,
      problems: ["article read marker data-article-body is missing"],
    },
    {
      name: "a works article with the read marker passes",
      path: "works/app/index.html",
      html: page(
        'lang="ja" data-page-type="works"',
        "<main><div data-article-body>x</div></main>",
      ),
      problems: [],
    },
    {
      name: "a blog article without the read marker fails",
      path: "blog/post/index.html",
      html: page('lang="ja" data-page-type="blog"', "<main></main>"),
      problems: [
        "page path is not classified in site-page.ts, so its measurement items cannot be checked",
        "article read marker data-article-body is missing",
      ],
    },
    {
      name: "a built page whose path is not classified fails",
      path: "new-feature/index.html",
      html: complete,
      problems: [
        "page path is not classified in site-page.ts, so its measurement items cannot be checked",
      ],
    },
    {
      name: "an unclassified redirect page is not audited",
      path: "moved/index.html",
      html: page(
        'lang="ja"',
        '<meta http-equiv="refresh" content="0;url=/">',
        '<script type="module" src="/js/ga4-init.js"></script>',
      ),
      problems: [],
    },
    {
      name: "the site verification file is not audited",
      path: "google8ac6c2c5c02c79f8.html",
      html: "google-site-verification: google8ac6c2c5c02c79f8.html\n",
      problems: [],
    },
  ];

  for (const testCase of cases) {
    it(testCase.name, () => {
      const problems = auditPageHtml(
        testCase.path,
        testCase.html,
        classifyPath,
      ).map((violation) => violation.problem);
      expect(problems).toEqual(testCase.problems);
    });
  }

  it("names the unclassified path in its violation", () => {
    expect(
      auditPageHtml("new-feature/index.html", complete, classifyPath),
    ).toEqual([
      {
        path: "new-feature/index.html",
        problem:
          "page path is not classified in site-page.ts, so its measurement items cannot be checked",
      },
    ]);
  });
});

const siteOutput = process.env.UMINO_SITE_OUTPUT;
describe.skipIf(!siteOutput)("built site output", () => {
  it("every prospect page and article page carries its measurement items", async () => {
    const violations = await auditBuiltSite(
      resolve(process.cwd(), siteOutput ?? ""),
      classifyPath,
    );
    expect(violations).toEqual([]);
  });

  it("English privacy policy declares English as its document language", () => {
    const html = readFileSync(
      resolve(siteOutput ?? "", "privacypolicy-en.html"),
      "utf8",
    );
    expect(html).toMatch(/<html\b[^>]*\blang="en"/);
  });
});
