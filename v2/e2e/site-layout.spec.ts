import { expect, test } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const siteDirectory = join(import.meta.dirname, "../../_site");
const googleSearchConsoleVerificationFile = "google8ac6c2c5c02c79f8.html";
const viewportSizes = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
];

const collectHtmlFiles = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) return collectHtmlFiles(entryPath);
    return entry.name.endsWith(".html") &&
      !entryPath.includes("/storybook/") &&
      relative(siteDirectory, entryPath) !== googleSearchConsoleVerificationFile
      ? [entryPath]
      : [];
  });

const sitePages = collectHtmlFiles(siteDirectory)
  .filter(
    (filePath) =>
      relative(siteDirectory, filePath) !== "ma/index.html" &&
      readFileSync(filePath, "utf8").includes("site-footer"),
  )
  .map((filePath) => `/${relative(siteDirectory, filePath)}`)
  .sort();

const originalBuildExceptions: Record<
  string,
  { footerPlacement?: boolean; horizontalOverflow?: boolean }
> = {
  "/index.html": { footerPlacement: true },
  "/lp-preview/assets/umino-ai-agent-development-field-record.html": {
    footerPlacement: true,
    horizontalOverflow: true,
  },
};

const liveBodyBackgrounds: Record<string, string> = {
  "/ai-shain/accounting/index.html": "rgb(246, 247, 249)",
  "/ai-shain/data-entry/index.html": "rgb(246, 247, 249)",
  "/ai-shain/ec/index.html": "rgb(246, 247, 249)",
  "/ai-shain/general-affairs/index.html": "rgb(246, 247, 249)",
  "/ai-shain/index.html": "rgb(246, 247, 249)",
  "/ai-shain/it-support/index.html": "rgb(246, 247, 249)",
  "/ai-shain/it-systems/index.html": "rgb(246, 247, 249)",
  "/ai-shain/payroll/index.html": "rgb(246, 247, 249)",
  "/ai-shain/sales-admin/index.html": "rgb(246, 247, 249)",
  "/ai-shain/support/index.html": "rgb(246, 247, 249)",
  "/ai-shain/translation/index.html": "rgb(246, 247, 249)",
  "/expo2026/index.html": "rgb(246, 247, 249)",
  "/expo2026/book/index.html": "rgb(246, 247, 249)",
  "/expo2026/it-support/index.html": "rgb(246, 247, 249)",
  "/expo2026/letter/index.html": "rgb(246, 247, 249)",
  "/lp-preview/assets/umino-ai-agent-development-field-record.html":
    "rgb(221, 221, 221)",
  "/lp-preview/generative-ai.html": "rgba(0, 0, 0, 0)",
  "/lp-preview/system-development.html": "rgba(0, 0, 0, 0)",
  "/lp-preview/system-renewal.html": "rgba(0, 0, 0, 0)",
  "/lp-preview/thanks/consultation/index.html": "rgb(247, 248, 250)",
  "/lp-preview/thanks/download/index.html": "rgb(247, 248, 250)",
  "/private/ma/index.html": "rgb(247, 248, 250)",
};

const layoutViolations = async (page: import("@playwright/test").Page) =>
  page.evaluate(() => {
    const footer = document.querySelector<HTMLElement>(".site-footer");
    if (!footer)
      return { footerPosition: null, footerTop: null, contentBottom: null };

    const footerStyle = getComputedStyle(footer);
    const footerTop = footer.getBoundingClientRect().top;
    const contentBottom = [...document.body.querySelectorAll<HTMLElement>("*")]
      .filter(
        (element) => element !== document.body && !footer.contains(element),
      )
      .flatMap((element) => {
        const style = getComputedStyle(element);
        const rectangle = element.getBoundingClientRect();
        if (
          style.display === "none" ||
          style.visibility === "hidden" ||
          Number(style.opacity) === 0 ||
          rectangle.width === 0 ||
          rectangle.height === 0 ||
          style.position === "fixed"
        ) {
          return [];
        }
        return [rectangle.bottom];
      })
      .reduce((maximum, bottom) => Math.max(maximum, bottom), 0);

    const controlsWithMatchingTextAndBackground = [
      ...document.querySelectorAll<HTMLElement>(
        "input, textarea, select, button",
      ),
    ]
      .filter((control) => {
        const rectangle = control.getBoundingClientRect();
        const style = getComputedStyle(control);
        return (
          style.display !== "none" &&
          style.visibility !== "hidden" &&
          Number(style.opacity) !== 0 &&
          rectangle.width > 0 &&
          rectangle.height > 0
        );
      })
      .flatMap((control) => {
        const controlStyle = getComputedStyle(control);
        let backgroundColor = controlStyle.backgroundColor;
        let backgroundElement: HTMLElement | null = control;
        while (
          backgroundColor === "rgba(0, 0, 0, 0)" &&
          backgroundElement.parentElement
        ) {
          backgroundElement = backgroundElement.parentElement;
          backgroundColor = getComputedStyle(backgroundElement).backgroundColor;
        }
        return controlStyle.color === backgroundColor
          ? [{ tagName: control.tagName, name: control.getAttribute("name") }]
          : [];
      });

    return {
      footerPosition: footerStyle.position,
      footerTop,
      contentBottom,
      bodyBackgroundColor: getComputedStyle(document.body).backgroundColor,
      documentScrollWidth: document.documentElement.scrollWidth,
      controlsWithMatchingTextAndBackground,
    };
  });

test.describe("site layout with the shared footer", () => {
  for (const viewportSize of viewportSizes) {
    for (const sitePage of sitePages) {
      test(`${sitePage} at ${viewportSize.width}px`, async ({ page }) => {
        await page.route("**/*", async (route) => {
          const requestUrl = new URL(route.request().url());
          if (requestUrl.hostname !== "127.0.0.1") {
            await route.abort();
            return;
          }
          await route.continue();
        });
        await page.setViewportSize(viewportSize);
        await page.goto(sitePage);
        const violations = await layoutViolations(page);
        const exceptions = originalBuildExceptions[sitePage] ?? {};
        if (!exceptions.footerPlacement) {
          expect(violations.footerPosition).toMatch(/^(static|relative)$/);
          expect(violations.footerTop).toBeGreaterThanOrEqual(
            violations.contentBottom ?? 0,
          );
        }
        expect(violations.bodyBackgroundColor).toBe(
          liveBodyBackgrounds[sitePage] ?? "rgb(255, 255, 255)",
        );
        if (!exceptions.horizontalOverflow) {
          expect(violations.documentScrollWidth).toBeLessThanOrEqual(
            viewportSize.width,
          );
        }
        expect(violations.controlsWithMatchingTextAndBackground).toEqual([]);
      });
    }
  }
});
