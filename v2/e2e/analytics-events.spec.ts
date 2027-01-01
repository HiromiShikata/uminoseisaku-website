import { expect, test, type Page } from "@playwright/test";

const guidePath = "/guide/ai/guide-7k2f9.html";

const stubAnalyticsRequests = async (page: Page) => {
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (
      url.includes("googletagmanager.com") ||
      url.includes("google-analytics.com") ||
      url.includes("clarity.ms")
    ) {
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
    await route.continue();
  });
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

test("records CTA, article completion, and web-vitals events through GA4 collect requests", async ({
  page,
}) => {
  await stubAnalyticsRequests(page);
  await page.goto(guidePath);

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
