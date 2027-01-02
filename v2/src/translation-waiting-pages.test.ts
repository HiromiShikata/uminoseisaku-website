import { describe, expect, it } from "vitest";
import {
  checkWaitingPages,
  type PageTranslationStatus,
  type WaitingPagesProblem,
} from "./translation-waiting-pages";
import { TRANSLATION_LANGUAGE_CODES } from "./site-language";

const allLanguages = TRANSLATION_LANGUAGE_CODES;
const complete: PageTranslationStatus = {
  japanesePath: "/complete.html",
  translatedLanguages: allLanguages,
};
const partial: PageTranslationStatus = {
  japanesePath: "/partial.html",
  translatedLanguages: ["en", "es"],
};

const cases: readonly {
  name: string;
  pages: readonly PageTranslationStatus[];
  listedPaths: readonly string[];
  baseListedPaths: readonly string[];
  expected: readonly WaitingPagesProblem[];
}[] = [
  {
    name: "accepts an incomplete page that is listed",
    pages: [partial],
    listedPaths: ["/partial.html"],
    baseListedPaths: ["/partial.html"],
    expected: [],
  },
  {
    name: "reports an incomplete page that is not listed",
    pages: [partial],
    listedPaths: [],
    baseListedPaths: [],
    expected: [{ kind: "incomplete-unlisted", japanesePath: "/partial.html" }],
  },
  {
    name: "reports a listed page that is already complete in every language",
    pages: [complete],
    listedPaths: ["/complete.html"],
    baseListedPaths: ["/complete.html"],
    expected: [
      { kind: "listed-already-complete", japanesePath: "/complete.html" },
    ],
  },
  {
    name: "accepts a complete page that is not listed",
    pages: [complete],
    listedPaths: [],
    baseListedPaths: [],
    expected: [],
  },
  {
    name: "reports a path added to the list compared with the base branch",
    pages: [partial],
    listedPaths: ["/partial.html"],
    baseListedPaths: [],
    expected: [{ kind: "added-to-list", japanesePath: "/partial.html" }],
  },
  {
    name: "does not report a path that was already listed on the base branch",
    pages: [partial],
    listedPaths: ["/partial.html"],
    baseListedPaths: ["/partial.html"],
    expected: [],
  },
];

describe("checkWaitingPages", () => {
  it.each(cases)(
    "$name",
    ({ pages, listedPaths, baseListedPaths, expected }) => {
      expect(
        checkWaitingPages({ pages, listedPaths, baseListedPaths }),
      ).toEqual(expected);
    },
  );

  it("treats a page missing one of the 11 translation languages as incomplete", () => {
    const missingOne: PageTranslationStatus = {
      japanesePath: "/almost.html",
      translatedLanguages: allLanguages.slice(1),
    };
    expect(
      checkWaitingPages({
        pages: [missingOne],
        listedPaths: [],
        baseListedPaths: [],
      }),
    ).toEqual([{ kind: "incomplete-unlisted", japanesePath: "/almost.html" }]);
  });
});
