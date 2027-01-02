import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { SITE_PAGES, classifySitePath, pageVersionPath } from "./site-page";

const pagesRoot = join(__dirname, "pages");

function listAstroFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const full = join(directory, name);
    if (statSync(full).isDirectory()) return listAstroFiles(full);
    return name.endsWith(".astro") ? [full] : [];
  });
}

function publicPathOf(routeFile: string): string {
  const segments = relative(pagesRoot, routeFile)
    .replace(/\.astro$/, "")
    .split("/");
  const last = segments.at(-1) ?? "";
  if (last === "index") {
    const directory = segments.slice(0, -1);
    return directory.length === 0 ? "/" : `/${directory.join("/")}/`;
  }
  if (last.startsWith("[")) return `/${segments.join("/")}`;
  return `/${segments.join("/")}.html`;
}

describe("classifySitePath", () => {
  it("classifies a Japanese prospective-customer page", () => {
    expect(classifySitePath("/about.html")).toMatchObject({
      outcome: "classified",
      language: "ja",
      path: "/about.html",
      page: {
        japanesePath: "/about.html",
        pageType: "company",
        forProspectiveCustomers: true,
      },
    });
  });

  it("classifies a prefixed page in its language and Japanese path", () => {
    expect(classifySitePath("/en/cases/acme-2026")).toMatchObject({
      outcome: "classified",
      language: "en",
      path: "/en/cases/acme-2026",
      page: {
        japanesePath: "/cases/[slug]",
        pageType: "case",
        forProspectiveCustomers: true,
      },
    });
  });

  it("classifies a hand-written English page as that language's version", () => {
    expect(classifySitePath("/privacypolicy-en.html")).toMatchObject({
      outcome: "classified",
      language: "en",
      page: { japanesePath: "/privacypolicy.html" },
    });
  });

  it("returns unclassified for the generated path of a page that has a hand-written version in that language", () => {
    expect(classifySitePath("/en/privacypolicy.html")).toEqual({
      outcome: "unclassified",
      path: "/en/privacypolicy.html",
    });
  });

  const notForProspects: readonly string[] = [
    "/expo2026/",
    "/expo2026/giveaway/B07CBP9FFT/",
    "/expo2026/giveaway/thanks.html",
    "/private/ma/",
    "/ma/",
    "/lp-preview/generative-ai/",
    "/lp-preview/thanks/download/",
    "/termux-app/open/",
    "/guide/ai/thanks.html",
  ];

  it.each(notForProspects)(
    "marks %s as not for prospective customers",
    (path) => {
      const result = classifySitePath(path);
      expect(result.outcome).toBe("classified");
      if (result.outcome !== "classified") return;
      expect(result.page.forProspectiveCustomers).toBe(false);
    },
  );

  it("returns unclassified for a path that no page owns", () => {
    expect(classifySitePath("/no-such-page.html")).toEqual({
      outcome: "unclassified",
      path: "/no-such-page.html",
    });
  });

  it("returns unclassified for an unknown prefixed path", () => {
    expect(classifySitePath("/de/no-such-page.html")).toEqual({
      outcome: "unclassified",
      path: "/de/no-such-page.html",
    });
  });
});

describe("pageVersionPath", () => {
  it("returns the hand-written path for a language that has one", () => {
    const privacy = SITE_PAGES.find(
      (page) => page.japanesePath === "/privacypolicy.html",
    );
    expect(privacy).toBeDefined();
    if (!privacy) return;
    expect(pageVersionPath(privacy, "en")).toBe("/privacypolicy-en.html");
  });

  it("returns the generated path for a language without a hand-written version", () => {
    const about = SITE_PAGES.find(
      (page) => page.japanesePath === "/about.html",
    );
    expect(about).toBeDefined();
    if (!about) return;
    expect(pageVersionPath(about, "de")).toBe("/de/about.html");
    expect(pageVersionPath(about, "ja")).toBe("/about.html");
  });
});

describe("SITE_PAGES", () => {
  it("has a unique Japanese path per page", () => {
    const paths = SITE_PAGES.map((page) => page.japanesePath);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("has no Japanese path that starts with a language prefix", () => {
    for (const page of SITE_PAGES) {
      expect(page.japanesePath).not.toMatch(
        /^\/(en|es|th|vi|fil|jam|ms|de|fr|el|ru)(\/|$)/,
      );
    }
  });

  it("has no hand-written path that is used twice", () => {
    const paths = SITE_PAGES.flatMap((page) =>
      page.handWrittenTranslations.map((t) => t.path),
    );
    expect(new Set(paths).size).toBe(paths.length);
  });
});

describe("every route file on main", () => {
  it("is classified by SITE_PAGES", () => {
    const routes = listAstroFiles(pagesRoot).map(publicPathOf);
    expect(routes.length).toBeGreaterThan(0);
    for (const route of routes) {
      expect({ route, outcome: classifySitePath(route).outcome }).toEqual({
        route,
        outcome: "classified",
      });
    }
  });
});
