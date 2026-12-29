import { readFileSync, readdirSync, statSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

const lpPreviewRoot = resolve(__dirname, "../../_site/lp-preview");
const googleAdsTagId = "AW-10894247126";
const googleAdsScriptSource =
  "https://www.googletagmanager.com/gtag/js?id=AW-10894247126";

const thankYouPages = [
  {
    relativePath: "thanks/consultation/index.html",
    conversionLabel: "AW-10894247126/_tTiCMPdvr8dENaJ5Moo",
  },
  {
    relativePath: "thanks/download/index.html",
    conversionLabel: "AW-10894247126/p6AxCI-Xw78dENaJ5Moo",
  },
];

const listHtmlFiles = (directoryPath: string): string[] =>
  readdirSync(directoryPath).flatMap((entryName) => {
    const entryPath = resolve(directoryPath, entryName);
    if (statSync(entryPath).isDirectory()) {
      return listHtmlFiles(entryPath);
    }
    return statSync(entryPath).isFile() && entryName.endsWith(".html")
      ? [entryPath]
      : [];
  });

describe("Google Ads conversion tags on thank-you pages", () => {
  it.each(thankYouPages)(
    "$relativePath contains its conversion tag in head and executes it",
    ({ relativePath, conversionLabel }) => {
      const html = readFileSync(resolve(lpPreviewRoot, relativePath), "utf8");
      const document = new DOMParser().parseFromString(html, "text/html");
      const gtagScript = document.head.querySelector(
        `script[src="${googleAdsScriptSource}"]`,
      );

      expect(gtagScript).not.toBeNull();
      expect(gtagScript?.parentElement).toBe(document.head);
      expect(gtagScript?.hasAttribute("async")).toBe(true);

      const sandbox: Record<string, unknown> = {};
      sandbox.window = sandbox;
      vm.createContext(sandbox);
      for (const script of document.querySelectorAll(
        'script:not([src]):not([type="application/ld+json"])',
      )) {
        vm.runInContext(script.textContent ?? "", sandbox);
      }

      const entries = ((sandbox.dataLayer as unknown[] | undefined) ?? []).map(
        (entry) =>
          JSON.parse(
            JSON.stringify(
              Array.isArray(entry)
                ? entry
                : Array.from(entry as ArrayLike<unknown>),
            ),
          ),
      );
      expect(entries).toContainEqual(["config", googleAdsTagId]);
      expect(entries).toContainEqual([
        "event",
        "conversion",
        { send_to: conversionLabel },
      ]);
      expect(JSON.stringify(entries)).not.toContain(
        thankYouPages.find((page) => page.relativePath !== relativePath)
          ?.conversionLabel ?? "",
      );
    },
  );
});

describe("Google Ads conversion tags are limited to thank-you pages", () => {
  it("does not include the Google Ads tag on other HTML pages", () => {
    const thankYouPagePaths = new Set(
      thankYouPages.map(({ relativePath }) =>
        resolve(lpPreviewRoot, relativePath),
      ),
    );
    const otherHtmlFiles = listHtmlFiles(lpPreviewRoot).filter(
      (filePath) => !thankYouPagePaths.has(filePath),
    );

    for (const filePath of otherHtmlFiles) {
      const source = readFileSync(filePath, "utf8");
      expect(source).not.toContain(googleAdsTagId);
      expect(source).not.toContain("googletagmanager");
    }
  });
});
