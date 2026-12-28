import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { globSync } from "glob";

const docsDirectory = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../docs/v2",
);

const htmlFiles = globSync("**/*.html", { cwd: docsDirectory }).sort();

test("renders the GA4 initializer in every v2 page head", async ({ page }) => {
  expect(htmlFiles).not.toHaveLength(0);

  for (const htmlFile of htmlFiles) {
    const pagePath =
      htmlFile === "index.html"
        ? ""
        : htmlFile.endsWith("/index.html")
          ? htmlFile.slice(0, -"index.html".length)
          : htmlFile;
    await page.goto(`/v2/${pagePath}`);
    await expect(
      page.locator('head script[type="module"][src="/js/ga4-init.js"]'),
    ).toHaveCount(1);
  }
});
