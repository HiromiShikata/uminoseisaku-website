import { readFileSync, readdirSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BOOKING_EVENT_NAME,
  CONTACT_EVENT_NAME,
  FORM_EVENT_NAME,
  GA4_MEASUREMENT_ID,
  GTAG_SCRIPT_URL,
  classifyLinkHref,
  startGa4,
  trackFormSubmit,
} from "../../docs/js/ga4.js";

const docsDirectory = resolve(__dirname, "../../_site");
const googleSearchConsoleVerificationFile = "google8ac6c2c5c02c79f8.html";
const dataLayerOf = (): unknown[] =>
  (window as unknown as { dataLayer?: unknown[] }).dataLayer ?? [];
const commandOf = (entry: unknown): unknown[] =>
  Array.from(entry as ArrayLike<unknown>);

beforeEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
  delete (window as unknown as { dataLayer?: unknown[] }).dataLayer;
  delete (window as unknown as { gtag?: unknown }).gtag;
  delete (window as unknown as { uminoGa4?: unknown }).uminoGa4;
});

describe("GA4 link classification", () => {
  const cases = [
    {
      href: "mailto:x@y",
      expected: {
        name: CONTACT_EVENT_NAME,
        params: { contact_method: "email" },
      },
    },
    {
      href: "tel:+81 90 5555 0199",
      expected: {
        name: CONTACT_EVENT_NAME,
        params: { contact_method: "phone" },
      },
    },
    {
      href: "https://calendar.app.google/kyuVrUq3Kqu7JhfMA",
      expected: {
        name: BOOKING_EVENT_NAME,
        params: { link_url: "https://calendar.app.google/kyuVrUq3Kqu7JhfMA" },
      },
    },
    { href: "https://example.com/", expected: null },
    { href: "/about.html", expected: null },
    { href: "#top", expected: null },
    { href: "", expected: null },
    { href: "https://calendar.google.com/event", expected: null },
    {
      href: "MAILTO:x@y",
      expected: {
        name: CONTACT_EVENT_NAME,
        params: { contact_method: "email" },
      },
    },
  ];

  it.each(cases)("classifies $href", ({ href, expected }) => {
    expect(classifyLinkHref(href)).toEqual(expected);
  });
});

describe("startGa4", () => {
  it("creates one GA4 script and one js/config command pair", () => {
    startGa4(document, window);

    expect(
      document.head.querySelectorAll(
        `script[src="${GTAG_SCRIPT_URL}?id=${GA4_MEASUREMENT_ID}"]`,
      ),
    ).toHaveLength(1);
    const commands = dataLayerOf().map(commandOf);
    expect(commands.filter(([name]) => name === "js")).toHaveLength(1);
    expect(
      commands.filter(
        ([name, measurementId]) =>
          name === "config" && measurementId === GA4_MEASUREMENT_ID,
      ),
    ).toHaveLength(1);
  });

  it("reuses an existing gtag/js script and still configures GA4 once", () => {
    const existingScript = document.createElement("script");
    existingScript.async = true;
    existingScript.src = `${GTAG_SCRIPT_URL}?id=AW-123456789`;
    document.head.append(existingScript);

    startGa4(document, window);

    expect(document.head.querySelectorAll("script")).toHaveLength(1);
    expect(
      dataLayerOf()
        .map(commandOf)
        .filter(([name, id]) => name === "config" && id === GA4_MEASUREMENT_ID),
    ).toHaveLength(1);
  });

  it("does not duplicate an existing GA4 config and binds click tracking", () => {
    (window as unknown as { dataLayer: unknown[] }).dataLayer = [
      ["js", new Date()],
      ["config", GA4_MEASUREMENT_ID],
    ];
    const anchor = document.createElement("a");
    anchor.href = "mailto:x@y";
    document.body.append(anchor);

    startGa4(document, window);
    anchor.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true }),
    );

    const commands = dataLayerOf().map(commandOf);
    expect(
      commands.filter(
        ([name, id]) => name === "config" && id === GA4_MEASUREMENT_ID,
      ),
    ).toHaveLength(1);
    expect(
      commands.filter(([name]) => name === "event" && name === "event"),
    ).toHaveLength(1);
  });

  it.each([
    {
      href: "mailto:x@y",
      name: CONTACT_EVENT_NAME,
      params: { contact_method: "email" },
    },
    {
      href: "tel:+81",
      name: CONTACT_EVENT_NAME,
      params: { contact_method: "phone" },
    },
    {
      href: "https://calendar.app.google/kyuVrUq3Kqu7JhfMA",
      name: BOOKING_EVENT_NAME,
      params: { link_url: "https://calendar.app.google/kyuVrUq3Kqu7JhfMA" },
    },
  ])(
    "tracks $href, including a child click, without preventing navigation",
    ({ href, name, params }) => {
      const anchor = document.createElement("a");
      anchor.href = href;
      const child = document.createElement("span");
      anchor.append(child);
      const click = new MouseEvent("click", {
        bubbles: true,
        cancelable: true,
      });
      document.body.append(anchor);

      startGa4(document, window);
      child.dispatchEvent(click);

      const events = dataLayerOf()
        .map(commandOf)
        .filter(([command]) => command === "event");
      expect(events).toEqual([
        ["event", name, { ...params, transport_type: "beacon" }],
      ]);
      expect(click.defaultPrevented).toBe(false);
    },
  );

  it("ignores ordinary links", () => {
    const anchor = document.createElement("a");
    anchor.href = "https://example.com/";
    document.body.append(anchor);
    startGa4(document, window);
    anchor.click();
    expect(
      dataLayerOf()
        .map(commandOf)
        .filter(([command]) => command === "event"),
    ).toEqual([]);
  });
});

describe("GA4 form event", () => {
  it("tracks the form name with beacon transport", () => {
    trackFormSubmit(window, "guide-ai-lead");
    expect(dataLayerOf().map(commandOf)).toEqual([
      [
        "event",
        FORM_EVENT_NAME,
        { form_name: "guide-ai-lead", transport_type: "beacon" },
      ],
    ]);
  });
});

describe("layout GA4 opt-in", () => {
  const ga4Pages = [
    "about.html",
    "data-analysis/index.html",
    "expo2026/book/index.html",
    "expo2026/giveaway/index.html",
    "expo2026/giveaway/thanks.html",
    "expo2026/index.html",
    "expo2026/it-support/index.html",
    "expo2026/letter/index.html",
    "guide/ai/guide-7k2f9.html",
    "guide/ai/index.html",
    "guide/ai/thanks.html",
    "index.html",
    "lp-preview/assets/umino-ai-agent-development-field-record.html",
    "lp-preview/generative-ai/index.html",
    "lp-preview/system-development/index.html",
    "lp-preview/system-renewal/index.html",
    "lp-preview/thanks/consultation/index.html",
    "lp-preview/thanks/download/index.html",
    "ma/index.html",
    "privacypolicy-corporate-advisory.html",
    "privacypolicy-en.html",
    "privacypolicy.html",
    "support.html",
    "termsofservice.html",
  ];

  it("loads GA4 only on pages that opted in, including redirect pages", () => {
    const giveawayPages = [
      "expo2026/giveaway/index.html",
      "expo2026/giveaway/thanks.html",
      ...readdirSync(resolve(docsDirectory, "expo2026/giveaway"), {
        withFileTypes: true,
      })
        .filter(
          (entry) => entry.isDirectory() && /^[A-Z0-9]{10}$/.test(entry.name),
        )
        .map((entry) => `expo2026/giveaway/${entry.name}/index.html`),
    ];
    for (const relativePath of [...ga4Pages, ...giveawayPages]) {
      const html = readFileSync(resolve(docsDirectory, relativePath), "utf8");
      expect(
        html.match(/src=\"\/js\/ga4-init\.js\"/g)?.length,
        relativePath,
      ).toBe(1);
    }
    for (const relativePath of ["v2/index.html", "v2/support/index.html"]) {
      const html = readFileSync(resolve(docsDirectory, relativePath), "utf8");
      expect(html.match(/src=\"\/js\/ga4-init\.js\"/g)?.length).toBe(1);
    }
    expect(
      readFileSync(
        resolve(docsDirectory, "termux-app/open/index.html"),
        "utf8",
      ),
    ).not.toContain('src="/js/ga4-init.js"');
  });
});

describe("public page GA4 wiring", () => {
  const htmlFilesUnder = (directory: string): string[] =>
    readdirSync(directory).flatMap((entry) => {
      const path = resolve(directory, entry);
      if (statSync(path).isDirectory()) return htmlFilesUnder(path);
      return path.endsWith(".html") ? [path] : [];
    });

  const expoLoaderOrderCases = [
    {
      page: "expo2026/index.html",
      loader: 'script[type="module"][src="ga-page.js"]',
    },
    {
      page: "expo2026/it-support/index.html",
      loader: 'script[type="module"][src="../ga-page.js"]',
    },
    {
      page: "expo2026/book/index.html",
      loader: 'script[type="module"][src="book-page.js"]',
    },
    {
      page: "expo2026/letter/index.html",
      loader: 'script[type="module"][src="letter-page.js"]',
    },
  ];

  it("wires every served HTML page without the dead Universal Analytics tag", () => {
    const htmlFiles = htmlFilesUnder(docsDirectory).filter((path) => {
      const relativePath = path.slice(docsDirectory.length + 1);
      return (
        !relativePath.startsWith("storybook/") &&
        !relativePath.startsWith("termux-app/") &&
        !relativePath.startsWith("v2/") &&
        !relativePath.startsWith("v2/astro-assets/") &&
        relativePath !== googleSearchConsoleVerificationFile
      );
    });

    for (const htmlFile of htmlFiles) {
      const parsed = new DOMParser().parseFromString(
        readFileSync(htmlFile, "utf8").replace(/<style[\s\S]*?<\/style>/g, ""),
        "text/html",
      );
      const relativePath = htmlFile.slice(docsDirectory.length + 1);
      const expoLoaderOrderCase = expoLoaderOrderCases.find(
        ({ page }) => page === relativePath,
      );
      if (expoLoaderOrderCase) {
        const scripts = Array.from(parsed.scripts);
        const ga4InitScript = parsed.querySelector<HTMLScriptElement>(
          'script[type="module"][src="/js/ga4-init.js"]',
        );
        const loaderScript = parsed.querySelector<HTMLScriptElement>(
          expoLoaderOrderCase.loader,
        );
        const isAfterLoader =
          ga4InitScript !== null &&
          loaderScript !== null &&
          scripts.indexOf(ga4InitScript) > scripts.indexOf(loaderScript);
        expect(
          parsed.head.contains(ga4InitScript) || isAfterLoader,
          htmlFile,
        ).toBe(true);
      } else if (relativePath === "google8ac6c2c5c02c79f8.html") {
        continue;
      } else {
        expect(
          parsed.head.querySelector(
            'script[type="module"][src="/js/ga4-init.js"]',
          ),
          htmlFile,
        ).not.toBeNull();
      }
      expect(
        Array.from(parsed.scripts).some(
          (script) =>
            script.src.includes("UA-115092203-1") ||
            script.src.includes("googletagmanager.com/gtag/js?id=UA-"),
        ),
        htmlFile,
      ).toBe(false);
      expect(
        Array.from(parsed.scripts).some((script) =>
          script.textContent?.includes("UA-115092203-1"),
        ),
        htmlFile,
      ).toBe(false);
    }
  });

  it("places GA4 initialization after each expo loader", () => {
    for (const { page, loader } of expoLoaderOrderCases) {
      const parsed = new DOMParser().parseFromString(
        readFileSync(resolve(docsDirectory, page), "utf8").replace(
          /<style[\s\S]*?<\/style>/g,
          "",
        ),
        "text/html",
      );
      const scripts = Array.from(parsed.scripts);
      const ga4InitScript = parsed.querySelector<HTMLScriptElement>(
        'script[type="module"][src="/js/ga4-init.js"]',
      );
      const loaderScript = parsed.querySelector<HTMLScriptElement>(loader);
      const ga4InitIndex = ga4InitScript ? scripts.indexOf(ga4InitScript) : -1;
      const loaderIndex = loaderScript ? scripts.indexOf(loaderScript) : -1;

      expect(
        ga4InitIndex >= 0 &&
          (parsed.head.contains(ga4InitScript) || ga4InitIndex > loaderIndex),
        `${page}: ga4-init is in the shared head or after the loader`,
      ).toBe(true);
    }
  });

  it("has an executable side-effect initializer", async () => {
    expect(() =>
      readFileSync(resolve(docsDirectory, "js/ga4-init.js"), "utf8"),
    ).not.toThrow();
    const productionWindow = {
      location: { hostname: "uminoseisaku.com" },
      navigator: { webdriver: false },
    } as unknown as Window & { dataLayer?: unknown[] };
    vi.stubGlobal("window", productionWindow);
    try {
      vi.resetModules();
      await import("../../docs/js/ga4-init.js");
      expect(
        (productionWindow.dataLayer ?? [])
          .map(commandOf)
          .some(([name, id]) => name === "config" && id === GA4_MEASUREMENT_ID),
      ).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("configures no GA4 tag for a visitor outside the production host", async () => {
    const localWindow = {
      location: { hostname: "localhost" },
      navigator: { webdriver: true },
    } as unknown as Window & { dataLayer?: unknown[] };
    vi.stubGlobal("window", localWindow);
    try {
      vi.resetModules();
      await import("../../docs/js/ga4-init.js");
      expect(localWindow.dataLayer).toBeUndefined();
      expect(
        document.querySelectorAll(
          'script[src^="https://www.googletagmanager.com"]',
        ),
      ).toHaveLength(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("renders the GA4 initializer in every opted-in page head", () => {
    const renderedPages = htmlFilesUnder(docsDirectory).filter(
      (renderedPage) => {
        const relativePath = renderedPage.slice(docsDirectory.length + 1);
        return (
          !relativePath.startsWith("storybook/") &&
          !relativePath.startsWith("termux-app/") &&
          !relativePath.startsWith("v2/") &&
          relativePath !== googleSearchConsoleVerificationFile
        );
      },
    );
    expect(renderedPages.length).toBeGreaterThan(0);
    for (const renderedPage of renderedPages) {
      const parsed = new DOMParser().parseFromString(
        readFileSync(renderedPage, "utf8").replace(
          /<style[\s\S]*?<\/style>/g,
          "",
        ),
        "text/html",
      );
      expect(
        parsed.head.querySelector(
          'script[type="module"][src="/js/ga4-init.js"]',
        ),
        renderedPage,
      ).not.toBeNull();
    }
  });
});
