import { expect, test } from "@playwright/test";

const viewportSizes = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
];

const abortExternalRequests = async (page: import("@playwright/test").Page) => {
  await page.route("**/*", async (route) => {
    const requestUrl = new URL(route.request().url());
    if (requestUrl.hostname !== "127.0.0.1") {
      await route.abort();
      return;
    }
    await route.continue();
  });
};

const readLayout = (page: import("@playwright/test").Page, selector: string) =>
  page.locator(selector).evaluate((element) => {
    const style = getComputedStyle(element);
    const rectangle = element.getBoundingClientRect();
    return {
      background: style.backgroundColor,
      border: style.border,
      columns: style.gridTemplateColumns,
      font: style.fontFamily,
      gap: style.gap,
      height: rectangle.height,
      left: rectangle.left,
      padding: style.padding,
      right: rectangle.right,
      top: rectangle.top,
      width: rectangle.width,
    };
  });

const assertFooterAfterContent = async (
  page: import("@playwright/test").Page,
) => {
  const footer = page.locator(".site-footer");
  await expect(footer).toHaveCount(1);
  const contentBottom = await page.locator("main").evaluate((element) => {
    const rectangle = element.getBoundingClientRect();
    return rectangle.bottom;
  });
  const footerTop = await footer.evaluate(
    (element) => element.getBoundingClientRect().top,
  );
  expect(footerTop).toBeGreaterThan(contentBottom + 16);
};

test.describe("site body layout", () => {
  for (const viewport of viewportSizes) {
    test.describe(`${viewport.width}px`, () => {
      test.use({ viewport });

      test("home cards, bands, hero translucency, and technical rows match the reference layout", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        await page.goto("/");

        const approaches = await readLayout(page, ".approaches");
        const cases = await readLayout(page, ".case-grid");
        const company = await readLayout(page, ".company");
        const technicalRow = await page
          .locator(".tech-rows > div")
          .first()
          .evaluate((element) => getComputedStyle(element).fontFamily);
        const heroBorder = await page.locator(".hero").evaluate((element) => {
          const style = getComputedStyle(element, "::after");
          return [style.borderTopColor, style.borderRightColor];
        });

        expect(approaches.columns.split(" ").length).toBe(
          viewport.width > 760 ? 4 : 1,
        );
        expect(approaches.background).toBe("rgba(0, 0, 0, 0)");
        expect(approaches.gap).toBe("0px");
        expect(cases.columns.split(" ").length).toBe(
          viewport.width > 760 ? 3 : 1,
        );
        expect(cases.background).toBe("rgba(0, 0, 0, 0)");
        expect(company.left).toBe(0);
        expect(company.right).toBe(viewport.width);
        expect(technicalRow).toContain("Murecho");
        expect(heroBorder).toEqual([
          "rgba(255, 255, 255, 0.13)",
          "rgba(255, 255, 255, 0.4)",
        ]);
      });

      test("the field record keeps its paper background and one separated footer", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        await page.goto(
          "/lp-preview/assets/umino-ai-agent-development-field-record.html",
        );
        expect(
          await page
            .locator("body")
            .evaluate((element) => getComputedStyle(element).backgroundColor),
        ).toBe("rgb(245, 247, 250)");
        await assertFooterAfterContent(page);
      });

      test("the consultation confirmation leaves a gap below the card", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        await page.goto("/lp-preview/thanks/consultation/");
        const cardBottom = await page
          .locator("main.card")
          .evaluate((element) => element.getBoundingClientRect().bottom);
        const footerTop = await page
          .locator(".site-footer")
          .evaluate((element) => element.getBoundingClientRect().top);
        expect(footerTop).toBeGreaterThan(cardBottom + 16);
      });

      test("data analysis heading boxes are centred on the table content", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        await page.goto("/data-analysis/");
        const alignment = await page
          .locator(".da-section")
          .first()
          .evaluate((section) => {
            const heading = section
              .querySelector("h2")!
              .getBoundingClientRect();
            const table = section
              .querySelector("table")!
              .getBoundingClientRect();
            return {
              leftDifference: Math.abs(heading.left - table.left),
              rightDifference: Math.abs(heading.right - table.right),
            };
          });
        expect(alignment.leftDifference).toBeLessThanOrEqual(1);
        expect(alignment.rightDifference).toBeLessThanOrEqual(1);
      });

      test("support purchase control has no extra border", async ({ page }) => {
        await abortExternalRequests(page);
        await page.goto("/support.html");
        await expect(page.locator('input[type="image"]')).toHaveCSS(
          "border-top-width",
          "0px",
        );
        await expect(page.locator('input[type="image"]')).toHaveCSS(
          "border-style",
          "none",
        );
      });

      test("giveaway products keep the reference grid columns", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        await page.goto("/expo2026/giveaway/");
        const grid = await readLayout(page, ".list-grid");
        expect(grid.columns.split(" ").length).toBe(
          viewport.width > 760 ? 3 : 1,
        );
        expect(grid.gap).toBe(viewport.width > 760 ? "22px" : "16px");
      });

      test("related pages keep one footer after their body", async ({
        page,
      }) => {
        await abortExternalRequests(page);
        const paths = [
          "/lp-preview/generative-ai/",
          "/lp-preview/system-development/",
          "/lp-preview/system-renewal/",
          "/guide/ai/",
          "/guide/ai/thanks.html",
          "/guide/ai/guide-7k2f9.html",
          "/expo2026/giveaway/B09KR9ZJZT/",
          "/expo2026/giveaway/B0FNMMLH4J/",
          "/ma/",
        ];
        for (const path of paths) {
          await page.goto(path);
          await assertFooterAfterContent(page);
        }
      });
    });
  }
});
