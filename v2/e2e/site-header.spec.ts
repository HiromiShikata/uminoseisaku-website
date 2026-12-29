import { expect, test } from "@playwright/test";

const navigation = [
  { label: "技術", href: "/#technology" },
  { label: "事例", href: "/#cases" },
  { label: "サービス", href: "/#services" },
  { label: "技術情報", href: "/#information" },
  { label: "会社概要", href: "/#company" },
];

const linkRows = async (page: import("@playwright/test").Page) => {
  const boxes = await page.locator(".site-header nav a").evaluateAll((links) =>
    links.map((link) => {
      const box = link.getBoundingClientRect();
      return { top: Math.round(box.top), left: box.left, right: box.right };
    }),
  );
  return {
    tops: [...new Set(boxes.map((box) => box.top))],
    rights: boxes.map((box) => box.right),
    lefts: boxes.map((box) => box.left),
  };
};

test.describe("site header layout", () => {
  test("keeps the nav links and header button inside a 400px viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 400, height: 800 });
    await page.goto("/");
    const links = page.locator(".site-header nav a");
    await expect(links).toHaveCount(navigation.length);
    const { tops, rights, lefts } = await linkRows(page);
    expect(tops.length).toBe(1);
    for (const right of rights) expect(right).toBeLessThanOrEqual(400);
    for (const left of lefts) expect(left).toBeGreaterThanOrEqual(0);
    for (let index = 0; index < navigation.length; index += 1) {
      await expect(links.nth(index)).toBeInViewport();
    }
    await expect(page.locator(".site-header > .button")).toBeInViewport();
  });

  test("keeps the nav links on one row at 1280px", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const { tops } = await linkRows(page);
    expect(tops.length).toBe(1);
  });

  test("keeps every nav link and the header button inside the viewport at each width", async ({
    page,
  }) => {
    await page.goto("/");
    const links = page.locator(".site-header nav a");
    const button = page.locator(".site-header > .button");
    await expect(links).toHaveCount(navigation.length);
    await expect(button).toHaveText("相談する");

    for (const width of [320, 375, 480, 600, 601, 640, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const viewportWidth = await page.evaluate(() => window.innerWidth);
      const boxes = await links.evaluateAll((navLinks) =>
        navLinks.map((link) => {
          const box = link.getBoundingClientRect();
          return {
            label: link.textContent?.trim() ?? "",
            left: box.left,
            right: box.right,
          };
        }),
      );

      const buttonBox = await button.evaluate((element) => {
        const box = element.getBoundingClientRect();
        return { left: box.left, right: box.right };
      });
      expect(buttonBox.left).toBeGreaterThanOrEqual(0);
      expect(buttonBox.right).toBeLessThanOrEqual(viewportWidth);

      for (const [index, box] of boxes.entries()) {
        expect(
          box.left,
          `${viewportWidth}px: link ${index + 1} left edge`,
        ).toBeGreaterThanOrEqual(0);
        expect(
          box.right,
          `${viewportWidth}px: link ${index + 1} right edge`,
        ).toBeLessThanOrEqual(viewportWidth);
      }

      for (const [index, item] of navigation.entries()) {
        await page.goto("/");
        await links.nth(index).click();
        await expect(page).toHaveURL(
          new RegExp(`${item.href.replace("/", "\\/")}$`),
        );
      }
    }
  });

  test("keeps the nav links readable and tappable on one row at 390px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const links = await page.locator(".site-header nav a").evaluateAll((all) =>
      all.map((link) => ({
        fontSize: Number.parseFloat(getComputedStyle(link).fontSize),
        height: link.getBoundingClientRect().height,
      })),
    );
    expect(links).toHaveLength(navigation.length);
    for (const link of links) {
      expect(link.fontSize).toBeGreaterThanOrEqual(13);
      expect(link.height).toBeGreaterThanOrEqual(24);
    }
    const { tops } = await linkRows(page);
    expect(tops.length).toBe(1);
    const button = await page.locator(".site-header > .button").boundingBox();
    expect(button?.height).toBeGreaterThanOrEqual(24);
  });

  for (const width of [320, 390, 600, 601, 760, 761]) {
    test(`overlaps and overflows nothing in the header at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);
      const boxes = await page
        .locator(".site-brand, .site-header nav a, .site-header > .button")
        .evaluateAll((elements) =>
          elements.map((element) => {
            const box = element.getBoundingClientRect();
            return {
              label: element.textContent?.trim() || "logo",
              left: box.left,
              right: box.right,
              top: box.top,
              bottom: box.bottom,
              clipped: element.scrollWidth > Math.ceil(box.width),
            };
          }),
        );
      expect(boxes).toHaveLength(navigation.length + 2);
      for (const [index, box] of boxes.entries()) {
        expect(box.left, box.label).toBeGreaterThanOrEqual(0);
        expect(box.right, box.label).toBeLessThanOrEqual(width);
        expect(box.clipped, box.label).toBe(false);
        for (const other of boxes.slice(index + 1)) {
          const overlaps =
            box.left < other.right &&
            other.left < box.right &&
            box.top < other.bottom &&
            other.top < box.bottom;
          expect(overlaps, `${box.label} and ${other.label}`).toBe(false);
        }
      }
    });
  }
});
