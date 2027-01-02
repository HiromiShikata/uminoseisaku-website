import { expect, test } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const siteDirectory = join(import.meta.dirname, "../../_site");
const companyName = "海野制作株式会社";
const googleSearchConsoleVerificationFile = "google8ac6c2c5c02c79f8.html";
const viewportSizes = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
];

const sampleDealBase64Url =
  "eyJpZCI6IngwMDAwIiwibGluZXMiOltbIuaJgOWcqOWcsOOBqOimj-aooSIsIuOCteODs-ODl-ODq-WcsOWfn-ODu-OCteODs-ODl-ODq-W-k-alreWToeaVsOOBgiJdLFsi5aOy5LiK6auYIiwi44K144Oz44OX44Or5aOy5LiK6auY44G_Il1dfQ";
const sampleCompanyNameBase64Url =
  Buffer.from("動作検証").toString("base64url");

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
      relative(siteDirectory, filePath) !== "ma/index.html" &&
      !isRedirect(readFileSync(filePath, "utf8")),
  )
  .map((filePath) => `/${relative(siteDirectory, filePath)}`)
  .sort();

test.describe("common site chrome", () => {
  test("shows one header, one footer and no second company bar on /private/ma/ with deal parameters", async ({
    page,
  }) => {
    await page.route(
      (url) => url.hostname !== "127.0.0.1",
      (route) => route.abort(),
    );
    for (const viewportSize of viewportSizes) {
      await page.setViewportSize(viewportSize);
      await page.goto(
        `/private/ma/?d=${sampleDealBase64Url}&c=${sampleCompanyNameBase64Url}`,
      );
      await expect(page.locator("main h1")).toHaveText("譲渡案件のご案内");
      await expect(page.locator("header")).toHaveCount(1);
      await expect(page.locator("header.site-header")).toBeVisible();
      await expect(page.locator("footer")).toHaveCount(1);
      await expect(page.locator("footer.site-footer")).toBeVisible();
      await expect(
        page
          .locator("body > :not(header, main, footer)")
          .getByText(companyName, { exact: true }),
      ).toHaveCount(0);
    }
  });

  test("finds the generated pages", () => {
    expect(generatedPages.length).toBeGreaterThan(30);
  });

  for (const path of generatedPages) {
    test(`shows one header, one footer and no second company bar on ${path}`, async ({
      page,
    }) => {
      await page.route(
        (url) => url.hostname !== "127.0.0.1",
        (route) => route.abort(),
      );
      for (const viewportSize of viewportSizes) {
        await page.setViewportSize(viewportSize);
        await page.goto(path, { waitUntil: "domcontentloaded" });
        if (path === "/guide/ai/index.html") {
          await expect(page.locator("header.site-header")).toHaveCount(0);
          await expect(page.locator("footer.site-footer")).toHaveCount(1);
          await expect(page.locator("footer.site-footer a")).toHaveCount(0);
          continue;
        }
        await expect(
          page.locator("header.site-header").filter({ visible: true }),
        ).toHaveCount(1);
        await expect(
          page.locator("footer.site-footer").filter({ visible: true }),
        ).toHaveCount(1);
        const companyBars = await page.evaluate((name) => {
          const header = document.querySelector("header.site-header")!;
          const headerBottom = header.getBoundingClientRect().bottom;
          return [...document.body.querySelectorAll<HTMLElement>("*")]
            .filter(
              (element) =>
                !element.closest(".site-header, .site-footer") &&
                element.innerText?.trim() === name &&
                element.getClientRects().length > 0 &&
                element.getBoundingClientRect().top < headerBottom + 64,
            )
            .map((element) => element.outerHTML);
        }, companyName);
        expect(companyBars).toEqual([]);
      }
    });
  }
});
