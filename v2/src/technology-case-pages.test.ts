import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { hasDetailPage, technologyCaseContent } from "./technology-case/rules";

const siteRoot = resolve(__dirname, "../../_site");
const repositoryRoot = resolve(__dirname, "../..");

const pageHtml = (relativePath: string): string =>
  readFileSync(resolve(siteRoot, relativePath), "utf8");

const { technologies } = technologyCaseContent;
const cases = technologyCaseContent.cases.filter(hasDetailPage);

describe("technology and case pages in the built site", () => {
  it("states the counts the published texts rely on", () => {
    const resultCount = technologyCaseContent.cases.reduce(
      (total, caseItem) => total + caseItem.results.length,
      0,
    );
    expect({
      technologies: technologies.length,
      casesWithResults: cases.length,
      results: resultCount,
    }).toEqual({ technologies: 303, casesWithResults: 16, results: 25 });
  });

  it("keeps figures that belong to other cases out of the sales-support case", () => {
    const salesCase = technologyCaseContent.cases.find(
      (caseItem) => caseItem.slug === "sales-support-ai-product",
    );
    const text = JSON.stringify(salesCase);
    const forbidden = [
      "ARM64",
      "Graviton",
      "最大20のAIエージェント",
      "PR",
      "20%",
      "1,284",
    ];
    expect(forbidden.filter((term) => text.includes(term))).toEqual([]);
  });

  it("serves every technology and case detail page at a trailing-slash path", () => {
    const expectedPaths = [
      ...technologies.map((tech) => `technologies/${tech.slug}/index.html`),
      ...cases.map((caseItem) => `cases/${caseItem.slug}/index.html`),
    ];
    expect(expectedPaths).toHaveLength(technologies.length + 16);
    expect(
      expectedPaths.filter((path) => !existsSync(resolve(siteRoot, path))),
    ).toEqual([]);
  });

  it("generates no case page for a case without results", () => {
    const unpublished = technologyCaseContent.cases.filter(
      (caseItem) => !hasDetailPage(caseItem),
    );
    expect(unpublished).toHaveLength(38);
    expect(
      unpublished.filter((caseItem) =>
        existsSync(resolve(siteRoot, `cases/${caseItem.slug}/index.html`)),
      ),
    ).toEqual([]);
  });

  it("links to no case page that is not generated", () => {
    const generated = new Set(cases.map((caseItem) => caseItem.slug));
    const built = [
      "index.html",
      "technologies/index.html",
      "cases/index.html",
      ...technologies.map((tech) => `technologies/${tech.slug}/index.html`),
      ...cases.map((caseItem) => `cases/${caseItem.slug}/index.html`),
    ];
    const dangling = built.flatMap((page) =>
      Array.from(pageHtml(page).matchAll(/href="\/cases\/([^"/]+)\/"/g))
        .map((match) => match[1] ?? "")
        .filter((slug) => !generated.has(slug))
        .map((slug) => `${page}: ${slug}`),
    );
    expect(dangling).toEqual([]);
  });

  it("serves the technology index and the case index", () => {
    expect(existsSync(resolve(siteRoot, "technologies/index.html"))).toBe(true);
    expect(existsSync(resolve(siteRoot, "cases/index.html"))).toBe(true);
  });

  it("names each technology in its own page heading", () => {
    const mismatched = technologies.filter(
      (tech) =>
        !pageHtml(`technologies/${tech.slug}/index.html`).includes(
          `<h1>${tech.name}</h1>`,
        ),
    );
    expect(mismatched.map((tech) => tech.slug)).toEqual([]);
  });

  it("names each case in its own page heading", () => {
    const mismatched = cases.filter(
      (caseItem) =>
        !pageHtml(`cases/${caseItem.slug}/index.html`).includes(
          `<h1>${caseItem.title}</h1>`,
        ),
    );
    expect(mismatched.map((caseItem) => caseItem.slug)).toEqual([]);
  });

  it("lists every technology once on the technology index", () => {
    const html = pageHtml("technologies/index.html");
    const items = html.match(/<li data-name="/g) ?? [];
    expect(items).toHaveLength(technologies.length);
  });

  it("lists every case on the case index", () => {
    const html = pageHtml("cases/index.html");
    const cards = html.match(/class="case-card"/g) ?? [];
    expect(cards).toHaveLength(cases.length);
  });

  it("links the top page to the technology index, the case index and every case card", () => {
    const html = pageHtml("index.html");
    expect(html).toContain('href="/technologies/"');
    expect(html).toContain('href="/cases/"');
    expect(html).toContain('href="/cases/customer-email-follow-up/"');
  });

  it("no longer ships the generated docs pages", () => {
    expect(existsSync(resolve(repositoryRoot, "docs/technologies"))).toBe(
      false,
    );
    expect(existsSync(resolve(repositoryRoot, "docs/cases"))).toBe(false);
    expect(
      existsSync(
        resolve(repositoryRoot, "v2/scripts/build-technology-case-pages.mjs"),
      ),
    ).toBe(false);
  });
});
