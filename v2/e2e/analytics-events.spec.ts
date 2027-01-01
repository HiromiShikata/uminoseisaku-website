import { expect, test, type Page } from "@playwright/test";

const guidePath = "/guide/ai/guide-7k2f9.html";
const productionOrigin = "https://uminoseisaku.com";
const analyticsHostPattern =
  /googletagmanager\.com|google-analytics\.com|clarity\.ms/;

type AnalyticsRecorder = { requests: string[] };

const routeTraffic = async (
  page: Page,
  localOrigin: string,
  recorder: AnalyticsRecorder,
) => {
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (analyticsHostPattern.test(url)) {
      recorder.requests.push(url);
      if (url.startsWith("https://www.googletagmanager.com/gtag/js")) {
        await route.fulfill({
          status: 200,
          contentType: "application/javascript",
          body: `
            window.dataLayer = window.dataLayer || [];
            window.gtag = function () {
              window.dataLayer.push(arguments);
            };
          `,
        });
        return;
      }
      await route.fulfill({ status: 204, body: "" });
      return;
    }
    if (url.startsWith(productionOrigin)) {
      const localUrl = new URL(url.slice(productionOrigin.length), localOrigin);
      const response = await route.fetch({ url: localUrl.toString() });
      await route.fulfill({ response });
      return;
    }
    if (url.startsWith(localOrigin)) {
      await route.continue();
      return;
    }
    await route.abort();
  });
};

const openAsProductionVisitor = async (page: Page, localOrigin: string) => {
  const recorder: AnalyticsRecorder = { requests: [] };
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => false });
  });
  await routeTraffic(page, localOrigin, recorder);
  await page.goto(`${productionOrigin}${guidePath}`, {
    waitUntil: "domcontentloaded",
  });
  return recorder;
};

const hasEvent = async (page: Page, name: string, parameter?: string) =>
  page.evaluate(
    ({ name, parameter }) => {
      const dataLayer =
        (window as unknown as { dataLayer?: unknown[] }).dataLayer ?? [];
      return dataLayer.some((entry) => {
        const command = Array.from(entry as ArrayLike<unknown>);
        const params = command[2] as Record<string, unknown> | undefined;
        return (
          command[0] === "event" &&
          command[1] === name &&
          (!parameter || Object.hasOwn(params ?? {}, parameter))
        );
      });
    },
    { name, parameter },
  );

test("records CTA, article completion, and web-vitals events for a production visitor", async ({
  page,
}, testInfo) => {
  const localOrigin = String(testInfo.project.use.baseURL);
  const recorder = await openAsProductionVisitor(page, localOrigin);
  await expect
    .poll(() => page.evaluate(() => typeof window.gtag))
    .toBe("function");
  expect(
    recorder.requests.some((url) =>
      url.startsWith("https://www.clarity.ms/tag/zzocpq5hlv"),
    ),
  ).toBe(true);

  await page.locator('a[href^="mailto:"]').first().click();
  await expect.poll(() => hasEvent(page, "cta_click", "cta_id")).toBe(true);

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect.poll(() => hasEvent(page, "article_read_complete")).toBe(true);

  await page.evaluate(() => {
    document.addEventListener(
      "click",
      () => {
        const start = performance.now();
        while (performance.now() - start < 150) {}
      },
      { capture: true },
    );
    (
      window as unknown as { interactionPresented: Promise<void> }
    ).interactionPresented = new Promise<void>((resolve) => {
      new PerformanceObserver((list) => {
        list
          .getEntries()
          .filter((entry) => entry.name === "click")
          .forEach(() => resolve());
      }).observe({ type: "event" });
    });
  });
  const clickPoint = await page.evaluate(() => {
    const candidates = [
      [5, 5],
      [window.innerWidth - 5, 5],
      [5, window.innerHeight - 5],
      [window.innerWidth - 5, window.innerHeight - 5],
    ];
    const point = candidates.find(([x, y]) => {
      const element = document.elementFromPoint(x, y);
      return !element?.closest("a, button, input, select, textarea");
    });
    if (!point) {
      throw new Error(
        "Could not find a viewport point outside interactive elements",
      );
    }
    return { x: point[0], y: point[1] };
  });
  await page.mouse.click(clickPoint.x, clickPoint.y);
  await page.evaluate(
    () =>
      (window as unknown as { interactionPresented: Promise<void> })
        .interactionPresented,
  );
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestIdleCallback(() => resolve(), { timeout: 1000 }),
      ),
  );

  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(() => hasEvent(page, "LCP", "metric_rating")).toBe(true);
  await expect.poll(() => hasEvent(page, "INP", "metric_rating")).toBe(true);
  await expect.poll(() => hasEvent(page, "CLS", "metric_rating")).toBe(true);
});

const openWithoutMeasurement = async (
  page: Page,
  testInfo: { project: { use: { baseURL?: string } } },
  url: string,
) => {
  const localOrigin = String(testInfo.project.use.baseURL);
  const recorder: AnalyticsRecorder = { requests: [] };
  await routeTraffic(page, localOrigin, recorder);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.locator('a[href^="mailto:"]').first().click();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(3000);
  return recorder;
};

test("sends no GA4 or Clarity traffic when the page is on localhost", async ({
  page,
}, testInfo) => {
  const localOrigin = String(testInfo.project.use.baseURL);
  const recorder = await openWithoutMeasurement(
    page,
    testInfo,
    `${localOrigin}${guidePath}`,
  );

  expect(recorder.requests).toHaveLength(0);
  expect(
    await page.evaluate(
      () => (window as unknown as { dataLayer?: unknown[] }).dataLayer,
    ),
  ).toBeUndefined();
  expect(
    await page
      .locator('script[src*="clarity.ms"], script[src*="googletagmanager"]')
      .count(),
  ).toBe(0);
});

test("sends no GA4 or Clarity traffic when the browser is automated on the production host", async ({
  page,
}, testInfo) => {
  const recorder = await openWithoutMeasurement(
    page,
    testInfo,
    `${productionOrigin}${guidePath}`,
  );

  expect(recorder.requests).toHaveLength(0);
});

test("sends no GA4 or Clarity traffic when a normal browser is on localhost", async ({
  page,
}, testInfo) => {
  const localOrigin = String(testInfo.project.use.baseURL);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => false });
  });
  const recorder = await openWithoutMeasurement(
    page,
    testInfo,
    `${localOrigin}${guidePath}`,
  );

  expect(recorder.requests).toHaveLength(0);
});
