import { expect, test } from "@playwright/test";

const widths = [360, 390, 1440];
const resultTexts = [
  "平均約3件 → 平均約13件",
  "2週間に1回 → 2日に1回〜毎日",
  "2名・4か月で約11万行、45種類のデータ",
  "20秒以上 → 2〜3秒",
];

test("keeps measured result headings from breaking inside words", async ({
  page,
}) => {
  await page.route("**/*", async (route) => {
    if (route.request().url().startsWith("http://127.0.0.1"))
      return route.continue();
    await route.abort();
  });

  const allViolations: string[] = [];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/guide/ai/");

    const headings = page.locator(".results strong");
    await expect(headings).toHaveCount(resultTexts.length);
    const violations = await headings.evaluateAll((elements, expectedTexts) => {
      const separators = /[、・ →〜]/;
      const failures: string[] = [];

      elements.forEach((element, elementIndex) => {
        const text = element.textContent ?? "";
        if (text !== expectedTexts[elementIndex]) {
          failures.push(
            `heading ${elementIndex} text was ${JSON.stringify(text)}`,
          );
          return;
        }

        const textNode = Array.from(element.childNodes).find(
          (node) => node.nodeType === Node.TEXT_NODE,
        );
        if (!textNode || !textNode.textContent) {
          failures.push(`heading ${elementIndex} has no text node`);
          return;
        }

        let segmentStart = 0;
        for (const segment of text.split(separators)) {
          for (let offset = 1; offset < segment.length; offset += 1) {
            const firstRange = document.createRange();
            firstRange.setStart(textNode, segmentStart + offset - 1);
            firstRange.setEnd(textNode, segmentStart + offset);
            const secondRange = document.createRange();
            secondRange.setStart(textNode, segmentStart + offset);
            secondRange.setEnd(textNode, segmentStart + offset + 1);
            const firstRect = firstRange.getClientRects()[0];
            const secondRect = secondRange.getClientRects()[0];
            if (!firstRect || !secondRect || firstRect.top !== secondRect.top) {
              failures.push(
                `heading ${elementIndex} broke ${JSON.stringify(
                  segment.slice(offset - 1, offset + 1),
                )}`,
              );
            }
          }
          segmentStart += segment.length + 1;
        }
      });

      return failures;
    }, resultTexts);

    allViolations.push(
      ...violations.map((violation) => `${width}px: ${violation}`),
    );
    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    if (hasHorizontalOverflow)
      allViolations.push(`${width}px: horizontal overflow`);
  }

  expect(allViolations, "measured result heading layout").toEqual([]);
});
