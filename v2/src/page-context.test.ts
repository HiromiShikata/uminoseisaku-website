import { describe, expect, it } from "vitest";
import { pageContextFor } from "./page-context";

describe("pageContextFor", () => {
  const cases = [
    {
      name: "a Japanese company page",
      path: "/about.html",
      expected: { language: "ja", pageType: "company", forProspectiveCustomers: true },
    },
    {
      name: "the Japanese top page",
      path: "/",
      expected: { language: "ja", pageType: "company", forProspectiveCustomers: true },
    },
    {
      name: "the English top page",
      path: "/en/",
      expected: { language: "en", pageType: "company", forProspectiveCustomers: true },
    },
    {
      name: "a case detail page built with a trailing slash",
      path: "/cases/acme-2026/",
      expected: { language: "ja", pageType: "case", forProspectiveCustomers: true },
    },
    {
      name: "an English case detail page built with a trailing slash",
      path: "/en/cases/acme-2026/",
      expected: { language: "en", pageType: "case", forProspectiveCustomers: true },
    },
    {
      name: "an English case detail page without a trailing slash",
      path: "/en/cases/acme-2026",
      expected: { language: "en", pageType: "case", forProspectiveCustomers: true },
    },
    {
      name: "the hand-written English privacy policy",
      path: "/privacypolicy-en.html",
      expected: { language: "en", pageType: "company", forProspectiveCustomers: true },
    },
    {
      name: "the generated path of a page that has a hand-written English version",
      path: "/en/privacypolicy.html",
      expected: { language: "en", pageType: undefined, forProspectiveCustomers: false },
    },
    {
      name: "a page that is not for prospective customers, even though its path is not a listed prefix",
      path: "/md/alpha/",
      expected: { language: "ja", pageType: "company", forProspectiveCustomers: false },
    },
    {
      name: "an unknown Japanese path",
      path: "/no-such-page.html",
      expected: { language: "ja", pageType: undefined, forProspectiveCustomers: false },
    },
    {
      name: "an unknown path in a language without a prefix match",
      path: "/de/no-such-page.html",
      expected: { language: "de", pageType: undefined, forProspectiveCustomers: false },
    },
  ];

  it("returns the language, page type and prospect flag for each path", () => {
    for (const testCase of cases) {
      expect({ name: testCase.name, context: pageContextFor(testCase.path) }).toEqual({
        name: testCase.name,
        context: testCase.expected,
      });
    }
  });
});
