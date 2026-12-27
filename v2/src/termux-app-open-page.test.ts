import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

const pagePath = resolve(__dirname, "../../_site/termux-app/open/index.html");
const pageUrl =
  "/termux-app/open/#hs-termux-open=TOKEN_PLACEHOLDER&url=https%3A%2F%2Fexample.com%2Fx&k=SECRET123";
const releaseUrl =
  "https://github.com/HiromiShikata/termux-app/releases/latest";
const apkUrl =
  "https://github.com/HiromiShikata/termux-app/releases/latest/download/termux-app_universal.apk";
const androidUserAgent =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const desktopUserAgent =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
const validFragment =
  "hs-termux-open=settings&url=https%3A%2F%2Fexample.com%2Fx&min-version-code=4378";
const expectedIntentUrl =
  "intent://uminoseisaku.com/termux-app/open#" +
  validFragment +
  "#Intent;scheme=https;package=com.termux;S.browser_fallback_url=https%3A%2F%2Fgithub.com%2FHiromiShikata%2Ftermux-app%2Freleases%2Flatest%2Fdownload%2Ftermux-app_universal.apk;end";

type Navigation = {
  target: string;
  hashAtNavigation: string;
  hrefAtNavigation: string;
};

function parsePage(): Document {
  return new DOMParser().parseFromString(
    readFileSync(pagePath, "utf8").replace(/<style[\s\S]*?<\/style>/g, ""),
    "text/html",
  );
}

function runFirstScript(
  document: Document,
  input: { url: string; userAgent: string },
): { document: Document; navigations: Navigation[] } {
  window.history.replaceState(null, "", input.url);
  const firstScript = document.querySelector("script");
  if (!firstScript) {
    throw new Error("The page must contain an inline script");
  }

  const navigations: Navigation[] = [];
  const stubLocation = {
    get hash() {
      return window.location.hash;
    },
    get pathname() {
      return window.location.pathname;
    },
    get search() {
      return window.location.search;
    },
    replace(target: string) {
      navigations.push({
        target,
        hashAtNavigation: window.location.hash,
        hrefAtNavigation: window.location.href,
      });
    },
  };
  const stubNavigator = { userAgent: input.userAgent };

  new Function("location", "history", "navigator", firstScript.textContent)(
    stubLocation,
    window.history,
    stubNavigator,
  );

  return { document, navigations };
}

function runPageOn(
  url: string,
  userAgent: string,
): { document: Document; navigations: Navigation[] } {
  return runFirstScript(parsePage(), { url, userAgent });
}

function intentUrlFor(fragment: string): string {
  return (
    "intent://uminoseisaku.com/termux-app/open#" +
    fragment +
    "#Intent;scheme=https;package=com.termux;S.browser_fallback_url=" +
    encodeURIComponent(apkUrl) +
    ";end"
  );
}

describe("Termux app open redirect stub", () => {
  it("removes the fragment before redirecting", () => {
    const { navigations, document } = runPageOn(pageUrl, desktopUserAgent);

    expect(navigations).toHaveLength(1);
    expect(navigations[0].target).toBe(releaseUrl);
    expect(navigations[0].hashAtNavigation).toBe("");
    expect(navigations[0].hrefAtNavigation).not.toContain("SECRET123");
    expect(navigations[0].hrefAtNavigation).not.toContain("hs-termux-open");
    expect(document.documentElement.outerHTML).not.toContain("SECRET123");
  });

  it("refreshes to the release page when scripts do not run", () => {
    const document = parsePage();
    const refresh = document.querySelector<HTMLMetaElement>(
      'meta[http-equiv="refresh"]',
    );

    expect(refresh).not.toBeNull();
    expect(refresh?.getAttribute("content")).toBe(`0; url=${releaseUrl}`);
    expect(
      document.querySelectorAll('meta[http-equiv="refresh"]'),
    ).toHaveLength(1);
  });

  it("protects indexing and referrer", () => {
    const document = parsePage();

    for (const [selector, content] of [
      ['meta[name="robots"]', "noindex"],
      ['meta[name="referrer"]', "no-referrer"],
    ]) {
      const meta = document.querySelector<HTMLMetaElement>(selector);
      expect(meta).not.toBeNull();
      expect(meta?.getAttribute("content")).toBe(content);
    }
  });

  it("loads no external resource and renders nothing", () => {
    const document = parsePage();

    for (const selector of [
      "link",
      "img",
      "iframe",
      "object",
      "embed",
      "base",
      "form",
      "script[src]",
    ]) {
      const externalElements = Array.from(
        document.querySelectorAll(selector),
      ).filter(
        (element) =>
          !(
            element instanceof HTMLScriptElement &&
            element.getAttribute("src") === "/js/ga4-init.js"
          ) &&
          !(
            element instanceof HTMLLinkElement &&
            element.getAttribute("href")?.includes("astro-assets")
          ) &&
          !(
            element instanceof HTMLImageElement &&
            element.getAttribute("src") === "/img/umino-logo-ja.svg"
          ),
      );
      expect(externalElements).toHaveLength(0);
    }
    expect(
      Array.from(document.querySelectorAll("style")).some((style) =>
        /@import|url\((?!data:)/.test(style.textContent ?? ""),
      ),
    ).toBe(false);
    expect(
      Array.from(document.querySelectorAll("[style]")).some((element) =>
        /url\(/.test(element.getAttribute("style") ?? ""),
      ),
    ).toBe(false);

    document
      .querySelectorAll("header, footer")
      .forEach((element) => element.remove());
    const urlAttributes = Array.from(
      document.body.querySelectorAll("*"),
    ).flatMap((element) =>
      ["src", "href", "action", "srcset", "data", "poster"].flatMap((name) =>
        element.hasAttribute(name) ? [element.getAttribute(name)] : [],
      ),
    );
    expect(urlAttributes.every((value) => value === releaseUrl)).toBe(true);
    expect(document.querySelector("main")?.textContent?.trim() ?? "").toBe("");
  });

  it("keeps the token out of the document after load", () => {
    const { document } = runPageOn(pageUrl, androidUserAgent);

    expect(document.documentElement.outerHTML).not.toContain("SECRET123");
    expect(document.documentElement.outerHTML).not.toContain(
      "TOKEN_PLACEHOLDER",
    );
  });

  it("opens the app through an intent with the fragment and an APK fallback on Android", () => {
    const { navigations, document } = runPageOn(
      `/termux-app/open/#${validFragment}`,
      androidUserAgent,
    );

    expect(navigations).toHaveLength(1);
    expect(navigations[0].target).toBe(expectedIntentUrl);
    expect(navigations[0].hashAtNavigation).toBe("");
    expect(navigations[0].hrefAtNavigation).not.toContain(validFragment);
    expect(document.documentElement.outerHTML).not.toContain(validFragment);
  });

  it("never puts the fragment into the fallback URL", () => {
    const { navigations } = runPageOn(
      `/termux-app/open/#${validFragment}`,
      androidUserAgent,
    );
    const fallback = navigations[0].target.match(
      /S\.browser_fallback_url=([^;]*);end$/,
    );

    expect(fallback).not.toBeNull();
    expect(decodeURIComponent(fallback?.[1] ?? "")).toBe(apkUrl);
    expect(decodeURIComponent(fallback?.[1] ?? "")).not.toContain("#");
    expect(decodeURIComponent(fallback?.[1] ?? "")).not.toContain("hs-termux");
  });

  it.each([
    ["desktop user agent", desktopUserAgent, `#${validFragment}`],
    [
      "iPhone user agent",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
      `#${validFragment}`,
    ],
    ["Android without a fragment", androidUserAgent, ""],
    ["Android without the payload key", androidUserAgent, "#foo=bar&url=x"],
    [
      "Android with a raw hash inside the payload",
      androidUserAgent,
      "#hs-termux-open=settings#injected",
    ],
    [
      "Android with an intent terminator inside the payload",
      androidUserAgent,
      "#hs-termux-open=settings;end",
    ],
    [
      "Android with a raw quote inside the payload",
      androidUserAgent,
      "#hs-termux-open=settings&url='x'",
    ],
    [
      "Android with a raw pipe inside the payload",
      androidUserAgent,
      "#hs-termux-open=settings|x",
    ],
  ])(
    "keeps the release page for %s",
    (_label: string, userAgent: string, fragment: string) => {
      const { navigations } = runPageOn(
        `/termux-app/open/${fragment}`,
        userAgent,
      );

      expect(navigations).toHaveLength(1);
      expect(navigations[0].target).toBe(releaseUrl);
    },
  );

  it("opens the intent for every fragment made only of allowed characters on Android", () => {
    const fragments = [
      "hs-termux-open=AZaz09._~%41&k=v+w-x",
      "hs-termux-open=settings&url=https%3A%2F%2Fexample.com%2Fa.b_c~d&min-version-code=4378",
      "hs-termux-open=a",
    ];

    const actual = fragments.map((fragment) => {
      const { navigations } = runPageOn(
        `/termux-app/open/#${fragment}`,
        androidUserAgent,
      );
      return {
        fragment,
        targets: navigations.map((navigation) => navigation.target),
      };
    });

    expect(actual).toEqual(
      fragments.map((fragment) => ({
        fragment,
        targets: [intentUrlFor(fragment)],
      })),
    );
  });

  it("keeps the release page on Android for every fragment with a delimiter, whitespace, a disallowed character, or no payload key", () => {
    const fragments = [
      "",
      "hs-termux-open=settings#x",
      "hs-termux-open=settings;x",
      "hs-termux-open=settings x",
      "hs-termux-open=settings!x",
      "hs-termux-open=settings'x",
      "hs-termux-open=settings(x)",
      "hs-termux-open=settings{x}",
      "hs-termux-open=settings|x",
      "hs-termux-open=settings^x",
      "hs-termux-open=settings\\x",
      "hs-termux-open=settings[x]",
      "hs-termux-open=settings/x",
      "hs-termux-open=settings?x",
      "hs-termux-open=settings:x",
      "hs-termux-open=settings@x",
      "hs-termux-open=settings$x",
      "hs-termux-open=settings,x",
      "hs-termux-open=settings*x",
      "hs-termux=settings&url=x",
      "hs-termux-open&url=x",
      "hs-termux-open=settings&url=https%3A%2F%2Fexample.com%2F%22x",
      "hs-termux-open=settings&url=https%3A%2F%2Fexample.com%2F%3Cx",
      "hs-termux-open=settings&url=https%3A%2F%2Fexample.com%2F%3Ex",
      "hs-termux-open=settings&url=https%3A%2F%2Fexample.com%2F%60x",
      "hs-termux-open=settings&url=https%3A%2F%2Fexample.com%2F%01x",
      "hs-termux-open=settings&url=https%3A%2F%2Fexample.com%2F%1Fx",
      "hs-termux-open=settings&url=https%3A%2F%2Fexample.com%2F%7Fx",
      "hs-termux-open=settings&url=https%3A%2F%2Fexample.com%2F%E3%81%82x",
    ];

    const actual = fragments.map((fragment) => {
      const { navigations } = runPageOn(
        `/termux-app/open/#${fragment}`,
        androidUserAgent,
      );
      return {
        fragment,
        targets: navigations.map((navigation) => navigation.target),
      };
    });

    expect(actual).toEqual(
      fragments.map((fragment) => ({ fragment, targets: [releaseUrl] })),
    );
  });

  it("keeps the release page for a valid fragment on every non-Android user agent", () => {
    const userAgents = [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
      "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0",
    ];

    const actual = userAgents.map((userAgent) => {
      const { navigations } = runPageOn(
        `/termux-app/open/#${validFragment}`,
        userAgent,
      );
      return navigations.map((navigation) => navigation.target);
    });

    expect(actual).toEqual(userAgents.map(() => [releaseUrl]));
  });

  it("removes the fragment from the history entry for every case", () => {
    const cases = [
      { userAgent: androidUserAgent, fragment: validFragment },
      { userAgent: desktopUserAgent, fragment: validFragment },
      { userAgent: androidUserAgent, fragment: "hs-termux-open=settings#x" },
    ];

    const actual = cases.map(({ userAgent, fragment }) => {
      const replaceState = vi.spyOn(window.history, "replaceState");
      try {
        runPageOn(`/termux-app/open/#${fragment}`, userAgent);
        return {
          hashAfterLoad: window.location.hash,
          replacedWithoutFragment: replaceState.mock.calls.some(
            ([, , url]) => typeof url === "string" && !url.includes("#"),
          ),
        };
      } finally {
        replaceState.mockRestore();
      }
    });

    expect(actual).toEqual(
      cases.map(() => ({ hashAfterLoad: "", replacedWithoutFragment: true })),
    );
  });
});
