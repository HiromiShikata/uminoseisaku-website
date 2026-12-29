import { beforeEach, describe, expect, it } from "vitest";
import { startClarity } from "../../docs/js/clarity.js";
import {
  GA4_MEASUREMENT_ID,
  gtagConfigParams,
  isQueryExcludedPath,
  startGa4,
} from "../../docs/js/ga4.js";

beforeEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
});

describe("query-excluded paths", () => {
  it.each([
    { pathname: "/expo2026/giveaway", expected: true },
    { pathname: "/expo2026/giveaway/", expected: true },
    { pathname: "/expo2026/giveaway/index.html", expected: true },
    { pathname: "/expo2026/giveaway/B07CBP9FFT/index.html", expected: true },
    { pathname: "/expo2026/giveaway-archive/", expected: false },
    { pathname: "/expo2026/", expected: false },
    { pathname: "/", expected: false },
  ])("$pathname -> $expected", ({ pathname, expected }) => {
    expect(isQueryExcludedPath(pathname)).toBe(expected);
  });
});

describe("GA4 page location on excluded paths", () => {
  it.each([
    {
      href: "https://uminoseisaku.com/expo2026/giveaway/?name=PERSON&email=a%40example.com",
      expected: {
        page_location: "https://uminoseisaku.com/expo2026/giveaway/",
      },
    },
    {
      href: "https://uminoseisaku.com/guide/ai/guide-7k2f9.html?utm_source=ad",
      expected: {},
    },
  ])("$href", ({ href, expected }) => {
    expect(gtagConfigParams(new URL(href))).toEqual(expected);
  });

  it("sends the page view on an excluded path without the query string", () => {
    const win = {
      location: new URL(
        "https://uminoseisaku.com/expo2026/giveaway/?name=PERSON&phone=0312345678",
      ),
      dataLayer: [] as unknown[],
    } as unknown as Window & { dataLayer: unknown[] };
    startGa4(document, win);
    const configCommands = win.dataLayer
      .map((entry) => Array.from(entry as ArrayLike<unknown>))
      .filter(([name, id]) => name === "config" && id === GA4_MEASUREMENT_ID);
    expect(configCommands).toEqual([
      [
        "config",
        GA4_MEASUREMENT_ID,
        { page_location: "https://uminoseisaku.com/expo2026/giveaway/" },
      ],
    ]);
  });
});

describe("Clarity on excluded paths", () => {
  it.each([
    { pathname: "/expo2026/giveaway/", loads: false },
    { pathname: "/expo2026/giveaway/B07CBP9FFT/index.html", loads: false },
    { pathname: "/guide/ai/guide-7k2f9.html", loads: true },
  ])("$pathname loads Clarity: $loads", ({ pathname, loads }) => {
    const doc = {
      location: { pathname },
      head: document.head,
      body: document.body,
      createElement: (tagName: string) => document.createElement(tagName),
    } as unknown as Document;
    startClarity(doc);
    const clarityScripts = document.querySelectorAll(
      'script[src*="clarity.ms/tag/"]',
    );
    expect(clarityScripts.length).toBe(loads ? 1 : 0);
  });
});
