import { expect, test } from "@playwright/test";

const linkRows = async (
  page: import("@playwright/test").Page,
): Promise<{ tops: number[]; rights: number[]; lefts: number[] }> => {
  const boxes = await page
    .locator(".site-header__nav-link")
    .evaluateAll((links) =>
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

test.describe("v2 site header layout", () => {
  test("wraps the nav links onto two rows inside a 400px viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 400, height: 800 });
    await page.goto("/v2/");
    const links = page.locator(".site-header__nav-link");
    await expect(links).toHaveCount(7);
    const { tops, rights, lefts } = await linkRows(page);
    expect(tops.length).toBe(2);
    for (const right of rights) expect(right).toBeLessThanOrEqual(400);
    for (const left of lefts) expect(left).toBeGreaterThanOrEqual(0);
    for (let index = 0; index < 7; index += 1) {
      await expect(links.nth(index)).toBeInViewport();
    }
  });

  test("keeps the nav links on one row at 1280px", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/v2/");
    const { tops } = await linkRows(page);
    expect(tops.length).toBe(1);
  });

  test("keeps every nav link, including Contact, inside the viewport at each width", async ({
    page,
  }) => {
    await page.goto("/v2/");
    const links = page.locator(".site-header__nav-link");
    await expect(links).toHaveCount(7);
    const contact = links.last();
    await expect(contact).toHaveText("Contact");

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

      for (const [index, box] of boxes.entries()) {
        expect(
          box.left,
          `${viewportWidth}px: link ${index + 1} (${box.label}) left edge at ${box.left}px`,
        ).toBeGreaterThanOrEqual(0);
        expect(
          box.right,
          `${viewportWidth}px: link ${index + 1} (${box.label}) right edge at ${box.right}px`,
        ).toBeLessThanOrEqual(viewportWidth);
      }

      await contact.click();
      await expect(page).toHaveURL(/#contact$/);
    }
  });
});
