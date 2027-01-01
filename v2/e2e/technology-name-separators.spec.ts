import { expect, test } from "@playwright/test";

const viewportSizes = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];

for (const viewport of viewportSizes) {
  test(`draws a separator and a gap between adjacent technology names at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.locator("#information details summary").click();
    const adjacentPairs = await page
      .locator("#information .updates article > div > p")
      .evaluateAll((paragraphs) =>
        paragraphs.flatMap((paragraph) => {
          const names = Array.from(paragraph.children);
          return names.slice(1).map((name, index) => {
            const previous = names[index];
            if (previous === undefined) {
              throw new Error("the name before a technology name is missing");
            }
            const previousRectangle = previous.getBoundingClientRect();
            const nameRectangle = name.getBoundingClientRect();
            return {
              text: `${previous.textContent?.trim()} | ${name.textContent?.trim()}`,
              borderLeftWidth: getComputedStyle(name).borderLeftWidth,
              gap: nameRectangle.left - previousRectangle.right,
              sameLine: Math.abs(nameRectangle.top - previousRectangle.top) < 2,
            };
          });
        }),
      );
    expect(adjacentPairs).toHaveLength(12);
    for (const pair of adjacentPairs) {
      expect(pair.borderLeftWidth, pair.text).toBe("1px");
      if (pair.sameLine) {
        expect(pair.gap, pair.text).toBeGreaterThan(0);
      }
    }
  });
}
