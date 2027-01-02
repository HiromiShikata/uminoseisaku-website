import { beforeEach, describe, expect, it } from "vitest";
import {
  GA4_MEASUREMENT_ID,
  pageContextParams,
  startGa4,
} from "../../docs/js/ga4.js";
import { startClarity } from "../../docs/js/clarity.js";

type Command = unknown[];
const dataLayerOf = (): Command[] =>
  ((window as unknown as { dataLayer?: unknown[] }).dataLayer ?? []).map(
    (entry) => Array.from(entry as ArrayLike<unknown>),
  );

beforeEach(() => {
  delete (window as unknown as { dataLayer?: unknown[] }).dataLayer;
  delete (window as unknown as { gtag?: unknown }).gtag;
  delete (window as unknown as { clarity?: unknown }).clarity;
  document.head.innerHTML = "";
  document.body.innerHTML = "";
});

describe("page context parameters", () => {
  const cases = [
    {
      name: "type and language declared by the HTML",
      lang: "ja",
      pageType: "news",
      expected: { content_group: "news", page_language: "ja" },
    },
    {
      name: "language only when the page type is undecided",
      lang: "en",
      pageType: null,
      expected: { page_language: "en" },
    },
    {
      name: "nothing when the HTML declares neither",
      lang: null,
      pageType: null,
      expected: {},
    },
  ];
  for (const testCase of cases) {
    it(testCase.name, () => {
      document.documentElement.removeAttribute("lang");
      document.documentElement.removeAttribute("data-page-type");
      if (testCase.lang !== null)
        document.documentElement.setAttribute("lang", testCase.lang);
      if (testCase.pageType !== null) {
        document.documentElement.setAttribute(
          "data-page-type",
          testCase.pageType,
        );
      }
      expect(pageContextParams(document)).toEqual(testCase.expected);
    });
  }
});

describe("page context parameters without a document element", () => {
  const cases = [
    {
      name: "returns no parameters",
      document: {} as Document,
      expected: {},
    },
  ];
  for (const testCase of cases) {
    it(testCase.name, () => {
      let actual: ReturnType<typeof pageContextParams> | undefined;
      expect(() => {
        actual = pageContextParams(testCase.document);
      }).not.toThrow();
      expect(actual).toEqual(testCase.expected);
    });
  }
});

describe("GA4 page context", () => {
  it("sets content_group and page_language before the config that sends the first page_view", () => {
    document.documentElement.setAttribute("lang", "ja");
    document.documentElement.setAttribute("data-page-type", "news");
    startGa4(document, window);
    const commands = dataLayerOf();
    const setIndex = commands.findIndex((command) => command[0] === "set");
    const configIndex = commands.findIndex(
      (command) => command[0] === "config" && command[1] === GA4_MEASUREMENT_ID,
    );
    expect(setIndex).toBeGreaterThanOrEqual(0);
    expect(configIndex).toBeGreaterThan(setIndex);
    expect(commands[setIndex][1]).toEqual({
      content_group: "news",
      page_language: "ja",
    });
  });

  it("sends no set command when the HTML declares no page context", () => {
    document.documentElement.removeAttribute("lang");
    document.documentElement.removeAttribute("data-page-type");
    startGa4(document, window);
    expect(dataLayerOf().some((command) => command[0] === "set")).toBe(false);
  });
});

describe("Clarity page context", () => {
  it("sends the same two values with clarity set", () => {
    document.documentElement.setAttribute("lang", "en");
    document.documentElement.setAttribute("data-page-type", "case");
    startClarity(document, window);
    const clarity = (
      window as unknown as { clarity: { q: ArrayLike<unknown>[] } }
    ).clarity;
    const calls = clarity.q.map((call) => Array.from(call));
    expect(calls).toEqual([
      ["set", "content_group", "case"],
      ["set", "page_language", "en"],
    ]);
  });
});
