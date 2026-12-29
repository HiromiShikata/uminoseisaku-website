import { beforeEach, describe, expect, it, vi } from "vitest";
import { startClarity } from "../../docs/js/clarity.js";
import {
  GA4_MEASUREMENT_ID,
  isQueryExcludedPath,
  removeQueryFromExcludedPath,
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

describe("query removal before measurement", () => {
  it("replaces the giveaway URL with its path and keeps the hash", () => {
    const replaceState = vi.fn();
    const win = {
      location: new URL(
        "https://uminoseisaku.com/expo2026/giveaway/?name=PERSON&email=a%40example.com#entry",
      ),
      history: { state: null, replaceState },
    } as unknown as Window;
    removeQueryFromExcludedPath(win);
    expect(replaceState).toHaveBeenCalledWith(
      null,
      "",
      "/expo2026/giveaway/#entry",
    );
  });

  it.each([
    {
      href: "https://uminoseisaku.com/guide/ai/guide-7k2f9.html?utm_source=ad",
    },
    { href: "https://uminoseisaku.com/expo2026/giveaway/" },
  ])("leaves $href unchanged", ({ href }) => {
    const replaceState = vi.fn();
    const win = {
      location: new URL(href),
      history: { state: null, replaceState },
    } as unknown as Window;
    removeQueryFromExcludedPath(win);
    expect(replaceState).not.toHaveBeenCalled();
  });

  it("sends the page view on a giveaway URL with no query values", () => {
    const win = {
      location: new URL("https://uminoseisaku.com/expo2026/giveaway/"),
      history: { state: null, replaceState: vi.fn() },
      dataLayer: [] as unknown[],
    } as unknown as Window & { dataLayer: unknown[] };
    startGa4(document, win);
    const configCommands = win.dataLayer
      .map((entry) => Array.from(entry as ArrayLike<unknown>))
      .filter(([name, id]) => name === "config" && id === GA4_MEASUREMENT_ID);
    expect(configCommands).toEqual([["config", GA4_MEASUREMENT_ID]]);
  });
});

describe("Clarity loads on every page, including the giveaway page", () => {
  it.each([
    { pathname: "/expo2026/giveaway/" },
    { pathname: "/guide/ai/guide-7k2f9.html" },
  ])("$pathname gets one Clarity tag", ({ pathname }) => {
    const doc = {
      location: { pathname },
      head: document.head,
      body: document.body,
      createElement: (tagName: string) => document.createElement(tagName),
    } as unknown as Document;
    startClarity(doc);
    startClarity(doc);
    expect(
      document.querySelectorAll('script[src*="clarity.ms/tag/"]').length,
    ).toBe(1);
  });
});
