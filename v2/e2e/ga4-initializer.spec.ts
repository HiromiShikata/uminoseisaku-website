import { globSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const siteDirectory = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../_site",
);
const googleSearchConsoleVerificationFile = "google8ac6c2c5c02c79f8.html";

const htmlFiles = globSync("**/*.html", { cwd: siteDirectory })
  .filter(
    (htmlFile) =>
      !htmlFile.startsWith("storybook/") &&
      !htmlFile.startsWith("termux-app/") &&
      !htmlFile.startsWith("v2/") &&
      htmlFile !== googleSearchConsoleVerificationFile,
  )
  .sort();

test("the built site has HTML pages to check", () => {
  expect(htmlFiles).not.toHaveLength(0);
});

for (const htmlFile of htmlFiles) {
  const pagePath =
    htmlFile === "index.html"
      ? ""
      : htmlFile.endsWith("/index.html")
        ? htmlFile.slice(0, -"index.html".length)
        : htmlFile;
  test(`/${pagePath} renders the GA4 initializer in its head`, async ({
    page,
  }) => {
    await page.goto(`/${pagePath}`);
    await expect(
      page.locator('head script[type="module"][src="/js/ga4-init.js"]'),
    ).toHaveCount(1);
  });
}
