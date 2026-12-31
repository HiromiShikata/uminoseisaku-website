import { expect, test } from "@playwright/test";

const bookingPagePath = "/expo2027osaka/poc/index.html";
const phoneViewportSizes = [
  { width: 390, height: 844 },
  { width: 360, height: 800 },
  { width: 320, height: 800 },
];
const bookingIframeHeightCases = [
  ...phoneViewportSizes.map((viewportSize) => ({
    viewportSize,
    minimumHeight: 1260,
    maximumHeight: 1320,
  })),
  {
    viewportSize: { width: 1280, height: 800 },
    minimumHeight: 664,
    maximumHeight: 760,
  },
];

const openBookingPage = async (
  page: import("@playwright/test").Page,
  viewportSize: { width: number; height: number },
) => {
  await page.route("**/*", async (route) => {
    const requestUrl = new URL(route.request().url());
    if (requestUrl.hostname !== "127.0.0.1") {
      await route.abort();
      return;
    }
    await route.continue();
  });
  await page.setViewportSize(viewportSize);
  await page.goto(bookingPagePath);
};

test.describe("Expo 2027 Osaka booking layout", () => {
  test.skip(
    process.env.FEATURE_EXPO2027OSAKA_POC !== "on",
    "FEATURE_EXPO2027OSAKA_POC is not on",
  );
  for (const iframeHeightCase of bookingIframeHeightCases) {
    test(`booking iframe height at ${iframeHeightCase.viewportSize.width}px`, async ({
      page,
    }) => {
      await openBookingPage(page, iframeHeightCase.viewportSize);
      const bookingIframe = page.locator(".booking .booking-iframe");
      await expect(bookingIframe).toHaveJSProperty("tagName", "IFRAME");
      const iframeHeight = await bookingIframe.evaluate(
        (element) => element.getBoundingClientRect().height,
      );
      expect(iframeHeight).toBeGreaterThanOrEqual(
        iframeHeightCase.minimumHeight,
      );
      expect(iframeHeight).toBeLessThanOrEqual(iframeHeightCase.maximumHeight);
    });
  }

  for (const viewportSize of phoneViewportSizes) {
    test(`no horizontal overflow at ${viewportSize.width}px`, async ({
      page,
    }) => {
      await openBookingPage(page, viewportSize);
      const documentScrollWidth = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect(documentScrollWidth).toBeLessThanOrEqual(viewportSize.width);
    });
  }

  for (const viewportSize of phoneViewportSizes) {
    test(`hero heading lines stay single-line at ${viewportSize.width}px`, async ({
      page,
    }) => {
      await openBookingPage(page, viewportSize);
      const headingLines = page.locator("#poc-title .h1-line");
      await expect(headingLines).toHaveCount(2);
      const lineHeights = await headingLines.evaluateAll((elements) =>
        elements.map((element) => {
          const style = getComputedStyle(element);
          const lineHeight = Number.parseFloat(style.lineHeight);
          const rectangle = element.getBoundingClientRect();
          return {
            clientWidth: element.clientWidth,
            scrollWidth: element.scrollWidth,
            clientHeight: element.clientHeight,
            scrollHeight: element.scrollHeight,
            lineHeight: Number.isNaN(lineHeight)
              ? rectangle.height
              : lineHeight,
          };
        }),
      );
      for (const lineHeight of lineHeights) {
        expect(lineHeight.scrollWidth).toBeLessThanOrEqual(
          lineHeight.clientWidth,
        );
        expect(lineHeight.scrollHeight).toBeLessThanOrEqual(
          Math.ceil(lineHeight.lineHeight),
        );
        expect(lineHeight.clientHeight).toBeLessThanOrEqual(
          Math.ceil(lineHeight.lineHeight),
        );
      }
    });
  }

  for (const viewportSize of [
    { width: 390, height: 844 },
    { width: 1280, height: 860 },
  ]) {
    test(`requested words stay on one line at ${viewportSize.width}px`, async ({
      page,
    }) => {
      await openBookingPage(page, viewportSize);
      const splitWords = await page.evaluate(
        (words: string[]) => {
          const splits: string[] = [];
          const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
          );
          const textNodes: Text[] = [];
          while (walker.nextNode()) textNodes.push(walker.currentNode as Text);
          for (const word of words) {
            for (const node of textNodes) {
              const text = node.textContent ?? "";
              let index = text.indexOf(word);
              while (index !== -1) {
                const range = document.createRange();
                range.setStart(node, index);
                range.setEnd(node, index + word.length);
                const tops = new Set(
                  [...range.getClientRects()].map((rect) =>
                    Math.round(rect.top),
                  ),
                );
                if (tops.size > 1) splits.push(word);
                index = text.indexOf(word, index + word.length);
              }
            }
          }
          return splits;
        },
        [
          "無料",
          "任せる",
          "計画",
          "300万円",
          "探します",
          "1時間",
          "大丈夫",
          "2週間",
          "ご契約",
          "お問い合わせ",
          "企業さま",
          "2027年1月21日",
          "月額5万円",
          "無料です",
          "資料づくり",
          "調べもの",
          "一緒に",
          "無料相談",
        ],
      );
      expect(splitWords).toEqual([]);
    });
  }

  test("starts the second lead sentence on a new line and keeps the h1 heavier and larger", async ({
    page,
  }) => {
    await openBookingPage(page, { width: 390, height: 844 });
    const measured = await page.evaluate(() => {
      const lead = document.querySelector(".lead");
      const h1 = document.querySelector("#poc-title");
      const topOf = (text: string) => {
        const walker = document.createTreeWalker(
          lead ?? document.body,
          NodeFilter.SHOW_TEXT,
        );
        while (walker.nextNode()) {
          const node = walker.currentNode as Text;
          const index = (node.textContent ?? "").indexOf(text);
          if (index !== -1) {
            const range = document.createRange();
            range.setStart(node, index);
            range.setEnd(node, index + text.length);
            return Math.round(range.getBoundingClientRect().top);
          }
        }
        return null;
      };
      return {
        firstTop: topOf("メールの返信"),
        secondTop: topOf("任せる"),
        h1Size: Number.parseFloat(
          getComputedStyle(h1 ?? document.body).fontSize,
        ),
        h1Weight: Number(getComputedStyle(h1 ?? document.body).fontWeight),
        leadSize: Number.parseFloat(
          getComputedStyle(lead ?? document.body).fontSize,
        ),
        leadWeight: Number(getComputedStyle(lead ?? document.body).fontWeight),
      };
    });
    expect(measured.secondTop).not.toBe(measured.firstTop);
    expect(measured.h1Size).toBeGreaterThan(measured.leadSize);
    expect(measured.h1Weight).toBeGreaterThan(measured.leadWeight);
  });
});
