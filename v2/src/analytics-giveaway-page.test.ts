import { beforeEach, describe, expect, it } from "vitest";
import { startClarity } from "../../docs/js/clarity.js";
import { GA4_MEASUREMENT_ID, startGa4 } from "../../docs/js/ga4.js";

beforeEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
});

describe("giveaway page measurement", () => {
  it("sends the page view on a giveaway URL with no query values", () => {
    const win = {
      location: new URL("https://uminoseisaku.com/expo2026/giveaway/"),
      history: { state: null, replaceState: () => undefined },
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
