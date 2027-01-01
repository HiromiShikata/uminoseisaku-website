import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { CASE_CARD_DETAIL_SLUGS } from "../src/technology-case/rules";

type Content = {
  technologies: { name: string; slug: string }[];
};

const content = JSON.parse(
  readFileSync(
    new URL("../content/technology-case-content.json", import.meta.url),
    "utf8",
  ),
) as Content;

const widths = [390, 1440];

const pages = [
  { name: "top page", path: "/" },
  { name: "technology index", path: "/technologies/" },
  { name: "case index", path: "/cases/" },
  { name: "technology with the most cases", path: "/technologies/linux/" },
  { name: "technology used in one case", path: "/technologies/codex/" },
  {
    name: "case with results",
    path: "/cases/medical-expert-matching-service/",
  },
  {
    name: "case with the most technologies",
    path: "/cases/sales-support-ai-product/",
  },
  { name: "typescript", path: "/technologies/typescript/" },
  { name: "membership website", path: "/cases/membership-website/" },
];

const horizontalOverflow = async (page: Page): Promise<number> =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

for (const width of widths) {
  test.describe(`layout at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const target of pages) {
      test(`${target.name} does not overflow horizontally`, async ({
        page,
      }) => {
        await page.goto(target.path, { waitUntil: "domcontentloaded" });
        await expect(page.locator("h1").first()).toBeVisible();
        expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      });
    }
  });
}

test("reaches a technology page through the top page and the technology index", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator(".section-link a[href='/technologies/']").first().click();
  await expect(page).toHaveURL(/\/technologies\/$/);
  await expect(page.locator("h1")).toHaveText("技術一覧");
  await page.locator(".tech-index a[href='/technologies/typescript/']").click();
  await expect(page).toHaveURL(/\/technologies\/typescript\/$/);
  await expect(page.locator("h1")).toHaveText("TypeScript");
});

test("reaches a case page from the top page card and returns through the breadcrumb", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator("#cases h3 a[href='/cases/membership-website/']").click();
  await expect(page).toHaveURL(/\/cases\/membership-website\/$/);
  await expect(page.locator("h1")).toHaveText("会員制ウェブサイト");
  await page.locator(".crumbs a[href='/cases/']").click();
  await expect(page).toHaveURL(/\/cases\/$/);
});

test("filters the technology list by the name in the URL query and keeps it on reload", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/technologies/");
  const total = content.technologies.length;
  await expect(page.locator("#tech-count")).toHaveText(`${total}件`);

  await page.locator("#tech-q").fill("type");
  await expect(page).toHaveURL(/\?q=type$/);
  const visibleNames = await page
    .locator(".tech-index > li:not([hidden])")
    .allTextContents();
  expect(visibleNames.length).toBeGreaterThan(0);
  expect(visibleNames.length).toBeLessThan(total);
  for (const name of visibleNames) {
    expect(name.trim().toLowerCase()).toContain("type");
  }

  await page.reload();
  await expect(page.locator("#tech-q")).toHaveValue("type");
  await expect(page.locator("#tech-count")).toHaveText(
    `${visibleNames.length}件`,
  );

  await page.locator("#tech-q").fill("");
  await expect(page).not.toHaveURL(/\?q=/);
  await expect(page.locator("#tech-count")).toHaveText(`${total}件`);
});

test("shows every technology with the list script disabled", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/technologies/");
  await expect(page.locator(".tech-index > li")).toHaveCount(
    content.technologies.length,
  );
  await context.close();
});

for (const width of widths) {
  test.describe(`left edges at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const target of pages) {
      test(`${target.name} lines up its lists with the heading`, async ({
        page,
      }) => {
        await page.goto(target.path, { waitUntil: "domcontentloaded" });
        const lefts = await page.evaluate(() => {
          const leftOf = (selector: string): number | null => {
            const element = document.querySelector(selector);
            return element === null
              ? null
              : element.getBoundingClientRect().left;
          };
          const selectors = [
            ".crumbs ol",
            ".facts",
            ".case-tech-list",
            ".case-list",
            ".own-works",
            ".related-links",
            ".tech-search",
            ".tech-categories",
            ".tech-index",
            ".case-cards",
            ".tech-rows",
          ];
          return {
            heading: leftOf("h1"),
            cardHeading: leftOf(".case-card h2"),
            tagList: leftOf(".case-card .tags-list"),
            lists: selectors.map((selector): [string, number | null] => [
              selector,
              leftOf(selector),
            ]),
          };
        });
        expect(lefts.heading).not.toBeNull();
        if (lefts.tagList !== null) {
          expect(
            Math.abs((lefts.tagList ?? 0) - (lefts.cardHeading ?? 0)),
            "the tag list of a case card against the card heading",
          ).toBeLessThanOrEqual(1);
        }
        for (const [selector, left] of lefts.lists) {
          if (left === null) {
            continue;
          }
          expect(
            Math.abs(left - (lefts.heading ?? 0)),
            `${selector} against the heading`,
          ).toBeLessThanOrEqual(1);
        }
      });
    }
  });
}

test("at 1440px each technology row starts its category and its first technology at the row's content top", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const rows = page.locator(".tech-list .tech-rows > div");
  const count = await rows.count();
  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index += 1) {
    const row = rows.nth(index);
    const rowBox = await row.boundingBox();
    const headingBox = await row.locator("h3").boundingBox();
    const firstTagBox = await row.locator(".tags > *").first().boundingBox();
    expect(rowBox && headingBox && firstTagBox).toBeTruthy();
    const contentTop = (rowBox?.y ?? 0) + 16;
    expect(
      Math.abs((headingBox?.y ?? 0) - contentTop),
      `category ${index}`,
    ).toBeLessThanOrEqual(4);
    expect(
      Math.abs((firstTagBox?.y ?? 0) - contentTop),
      `first technology ${index}`,
    ).toBeLessThanOrEqual(4);
  }
});

test("the top page links each card whose heading is in the agreed table and ends the technology list with an unlinked その他 label", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const cards = page.locator("#cases .case");
  const count = await cards.count();
  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index += 1) {
    const card = cards.nth(index);
    const heading = (await card.locator("h3").textContent())?.trim() ?? "";
    const slug = CASE_CARD_DETAIL_SLUGS[heading];
    if (slug === undefined) {
      await expect(card.locator("a")).toHaveCount(0);
      continue;
    }
    await expect(card.locator("h3 a")).toHaveAttribute(
      "href",
      `/cases/${slug}/`,
    );
  }
  const lastField = page.locator(".tech-list .tech-rows > div").last();
  await expect(lastField.locator("h3")).toHaveText("その他");
  await expect(lastField.locator(".tags > span").last()).toHaveText("その他");
  await expect(
    lastField.locator(".tags > span").last().locator("a"),
  ).toHaveCount(0);
});

test("the logistics case page is served under its own path and the old path is gone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/cases/logistics-saas/");
  await expect(page.locator("h1")).toHaveText("ロジスティクスSaaS");
  await expect(page.locator(".facts dd").first()).toHaveText("物流");
  const missing = await page.goto("/cases/knowledge-learning-evaluation-saas/");
  expect(missing?.status()).toBe(404);
});

test("a case without results has no detail page and its old path is gone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const missing = await page.goto("/cases/consumer-app-advisory/");
  expect(missing?.status()).toBe(404);
  await page.goto("/cases/");
  await expect(
    page.locator(".case-cards a[href='/cases/consumer-app-advisory/']"),
  ).toHaveCount(0);
  const missingOld = await page.goto("/cases/hardware-image-analysis-mvp/");
  expect(missingOld?.status()).toBe(404);
});

for (const width of widths) {
  test(`the technology index keeps the space above its contact block that a detail page keeps at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const gapAboveContact = async (path: string): Promise<number> => {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      return page.evaluate(() => {
        const contact = document.querySelector(".page-contact");
        const contentBottoms = Array.from(
          document.querySelectorAll(".tech-categories ul, .detail-section > *"),
        ).map((element) => element.getBoundingClientRect().bottom);
        if (contact === null || contentBottoms.length === 0) {
          throw new Error(
            `no content above the contact block on ${location.pathname}`,
          );
        }
        return (
          contact.getBoundingClientRect().top - Math.max(...contentBottoms)
        );
      });
    };
    const index = await gapAboveContact("/technologies/");
    const detail = await gapAboveContact("/technologies/typescript/");
    expect(detail).toBeGreaterThan(0);
    expect(Math.abs(index - detail)).toBeLessThanOrEqual(1);
  });
}
