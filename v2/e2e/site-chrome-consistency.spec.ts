import { expect, test, type Page } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const siteDirectory = join(import.meta.dirname, "../../_site");
const googleSearchConsoleVerificationFile = "google8ac6c2c5c02c79f8.html";
const referencePage = "/index.html";
const viewportSizes = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
  { width: 320, height: 700 },
];

const collectHtmlFiles = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      return relative(siteDirectory, entryPath) === "storybook"
        ? []
        : collectHtmlFiles(entryPath);
    }
    return entry.name.endsWith(".html") ? [entryPath] : [];
  });

const isRedirect = (html: string): boolean =>
  /http-equiv="refresh"/.test(html) || /<body>\s*<\/body>/.test(html);

const generatedPages = collectHtmlFiles(siteDirectory)
  .filter(
    (filePath) =>
      relative(siteDirectory, filePath) !==
        googleSearchConsoleVerificationFile &&
      !isRedirect(readFileSync(filePath, "utf8")),
  )
  .map((filePath) => `/${relative(siteDirectory, filePath)}`)
  .sort();

const measureChrome = async (page: Page, path: string) => {
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(() => {
    const round = (value: number) => Math.round(value * 100) / 100;
    const measure = (element: Element, originTop: number) => {
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        element: `${element.tagName} ${element.getAttribute("href") ?? ""}`,
        x: round(box.x),
        y: round(box.y - originTop),
        width: round(box.width),
        height: round(box.height),
        fontFamily: style.fontFamily,
        fontSize: style.fontSize,
        letterSpacing: style.letterSpacing,
      };
    };
    const measureBlock = (selector: string, originTop: number) => {
      const block = document.querySelector(selector)!;
      return [block, ...block.querySelectorAll("img, a, span")].map((element) =>
        measure(element, originTop),
      );
    };
    const footerTop = document
      .querySelector(".site-footer")!
      .getBoundingClientRect().top;
    return {
      header: measureBlock(".site-header", -window.scrollY),
      footer: measureBlock(".site-footer", footerTop),
    };
  });
};

test.describe("shared header and footer on every page", () => {
  test("finds the generated pages", () => {
    expect(generatedPages.length).toBeGreaterThan(30);
  });

  for (const path of generatedPages) {
    test(`match the home page on ${path}`, async ({ page }) => {
      await page.route(
        (url) => url.hostname !== "127.0.0.1",
        (route) => route.abort(),
      );
      for (const viewportSize of viewportSizes) {
        await page.setViewportSize(viewportSize);
        const reference = await measureChrome(page, referencePage);
        const actual = await measureChrome(page, path);
        expect(actual, `${path} at ${viewportSize.width}px`).toEqual(reference);
      }
    });

    test(`end with the footer at or below the bottom of the screen on ${path}`, async ({
      page,
    }) => {
      await page.route(
        (url) => url.hostname !== "127.0.0.1",
        (route) => route.abort(),
      );
      for (const viewportSize of viewportSizes) {
        await page.setViewportSize(viewportSize);
        await page.goto(path);
        const footerBottom = await page
          .locator(".site-footer")
          .evaluate(
            (element) =>
              element.getBoundingClientRect().bottom + window.scrollY,
          );
        expect(
          footerBottom,
          `${path} at ${viewportSize.width}px`,
        ).toBeGreaterThanOrEqual(viewportSize.height - 0.5);
      }
    });
  }
});
