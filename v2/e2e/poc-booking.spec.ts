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
});
