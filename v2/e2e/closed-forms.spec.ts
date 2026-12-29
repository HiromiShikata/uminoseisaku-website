import { expect, test, type Page, type Request } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const giveawayItems = [
  "B07CBP9FFT",
  "B0825Y61Y7",
  "B08V4W9P6K",
  "B09KR9ZJZT",
  "B09PMLJ8VN",
  "B09PMN664N",
  "B0B8G8TJXL",
  "B0BR6PVKJV",
  "B0CY8D7LS5",
  "B0DF78DF6Q",
  "B0DNJ9Z9QT",
  "B0FK39WCG8",
  "B0FNMMLH4J",
  "B0G525PDPX",
  "B0G526QWFG",
  "B0G69ZRMJW",
  "B0GX12JQVQ",
] as const;

const relayUrl =
  "https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions";
const closedAt = "2026-12-16T07:00:00Z";
const openAt = "2026-12-15T00:00:00Z";
const closedViewports = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
];

async function guardBrowserTraffic(page: Page, requests: Request[]) {
  await page.route("**/*", async (route) => {
    const requestUrl = new URL(route.request().url());
    if (requestUrl.toString() === relayUrl) {
      requests.push(route.request());
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ result: "ok" }),
      });
      return;
    }
    if (
      requestUrl.hostname !== "127.0.0.1" &&
      requestUrl.hostname !== "localhost"
    ) {
      await route.abort();
      return;
    }
    await route.continue();
  });
}

async function fillGiveawayForm(page: Page) {
  await page.locator("#giveaway-form input[name=name]").fill("Alex Example");
  await page
    .locator("#giveaway-form input[name=company]")
    .fill("Example Company");
  await page
    .locator("#giveaway-form input[name=email]")
    .fill("alex@example.test");
  await page.locator("#giveaway-form input[name=phone]").fill("0000000000");
  await page.locator("#giveaway-form input[name=postalCode]").fill("0000000");
  await page
    .locator("#giveaway-form input[name=address]")
    .fill("Example address");
  await page.locator("#giveaway-form input[name=consent]").check();
}

async function setGiveawayFormValues(page: Page) {
  await page.locator("#giveaway-form").evaluate((form) => {
    const giveawayForm = form as HTMLFormElement;
    const values = {
      name: "Alex Example",
      company: "Example Company",
      email: "alex@example.test",
      phone: "0000000000",
      postalCode: "0000000",
      address: "Example address",
    };
    for (const [name, value] of Object.entries(values)) {
      const field = giveawayForm.elements.namedItem(name);
      if (field instanceof HTMLInputElement) field.value = value;
    }
    const consent = giveawayForm.elements.namedItem("consent");
    if (consent instanceof HTMLInputElement) consent.checked = true;
  });
}

async function assertClosedGiveaway(page: Page, item: string) {
  const url = `/expo2026/giveaway/${item}/`;
  await page.goto(url);
  await expect(page.locator("#giveaway-form")).toBeHidden();
  await expect(page.locator("#closed-message")).toBeVisible();
  await setGiveawayFormValues(page);
  const beforeSubmit = page.url();
  await page.locator("#giveaway-form").evaluate((form) => {
    (form as HTMLFormElement).requestSubmit();
  });
  await page.waitForTimeout(100);
  expect(page.url()).toBe(beforeSubmit);
  await page.reload();
  await expect(page.locator("#giveaway-form")).toBeHidden();
  await expect(page.locator("#closed-message")).toBeVisible();
  await setGiveawayFormValues(page);
  const afterReload = page.url();
  await page.locator("#giveaway-form").evaluate((form) => {
    (form as HTMLFormElement).requestSubmit();
  });
  await page.waitForTimeout(100);
  expect(page.url()).toBe(afterReload);
}

test("closed giveaway pages hide the form at desktop and mobile sizes", async ({
  page,
}) => {
  const requests: Request[] = [];
  await guardBrowserTraffic(page, requests);
  await page.clock.install({ time: closedAt });
  for (const viewport of closedViewports) {
    await page.setViewportSize(viewport);
    await page.clock.setFixedTime(closedAt);
    await assertClosedGiveaway(page, "B0BR6PVKJV");
    await assertClosedGiveaway(page, "B09PMN664N");
  }
  expect(requests).toHaveLength(0);
});

test("giveaway submission remains the open-period POST contract", async ({
  page,
}) => {
  const requests: Request[] = [];
  await guardBrowserTraffic(page, requests);
  await page.clock.install({ time: openAt });
  await page.goto(`/expo2026/giveaway/${giveawayItems[0]}/`);
  await expect(page.locator("#giveaway-form")).toBeVisible();
  await fillGiveawayForm(page);
  await page.locator("#giveaway-form button[type=submit]").click();
  await expect(page).toHaveURL(/\/expo2026\/giveaway\/thanks\.html$/);
  expect(requests).toHaveLength(1);
  expect(requests[0].method()).toBe("POST");
  const body = JSON.parse(requests[0].postData() ?? "{}");
  expect(Object.values(body.fields)).toEqual(
    expect.arrayContaining([
      "Example Company",
      "Alex Example",
      "alex@example.test",
    ]),
  );
});

test("all giveaway item forms carry native submission protection", async ({
  page,
}) => {
  const requests: Request[] = [];
  await guardBrowserTraffic(page, requests);
  for (const item of giveawayItems) {
    await page.goto(`/expo2026/giveaway/${item}/`);
    await expect(page.locator("#giveaway-form")).toHaveAttribute(
      "onsubmit",
      "return false",
    );
  }
  expect(requests).toHaveLength(0);
});

const blockedScriptCases = [
  {
    path: "/expo2026/giveaway/B0BR6PVKJV/",
    form: "#giveaway-form",
    script: "giveaway-page.js",
    fill: fillGiveawayForm,
  },
  {
    path: "/expo2026/",
    form: "#expo-form",
    script: "expo-page.js",
    fill: async (page: Page) => {
      await page
        .locator("#expo-form input[name=company]")
        .fill("Example Company");
      await page.locator("#expo-form input[name=name]").fill("Alex Example");
      await page
        .locator("#expo-form input[name=email]")
        .fill("alex@example.test");
    },
  },
  {
    path: "/expo2026/it-support/",
    form: "#it-support-form",
    script: "it-support-page.js",
    fill: async (page: Page) => {
      await page
        .locator("#it-support-form input[name=company]")
        .fill("Example Company");
      await page
        .locator("#it-support-form input[name=name]")
        .fill("Alex Example");
      await page
        .locator("#it-support-form input[name=email]")
        .fill("alex@example.test");
    },
  },
  {
    path: "/data-analysis/",
    form: "#inquiry-form",
    script: "inquiry-form.js",
    fill: async (page: Page) => {
      await page
        .locator("#inquiry-form input[name=company]")
        .fill("Example Company");
      await page.locator("#inquiry-form input[name=name]").fill("Alex Example");
      await page
        .locator("#inquiry-form input[name=email]")
        .fill("alex@example.test");
      await page
        .locator("#inquiry-form textarea[name=purpose]")
        .fill("Example purpose");
      await page.locator("#inquiry-form input[name=consent]").check();
    },
  },
  {
    path: "/guide/ai/",
    form: "#lead-form",
    script: "lead-form.js",
    fill: async (page: Page) => {
      await page
        .locator("#lead-form input[name=company]")
        .fill("Example Company");
      await page.locator("#lead-form input[name=name]").fill("Alex Example");
      await page
        .locator("#lead-form select[name=title]")
        .selectOption({ index: 1 });
      await page
        .locator("#lead-form input[name=email]")
        .fill("alex@example.test");
      await page.locator("#lead-form input[name=consent]").check();
    },
  },
  {
    path: "/guide/ai/thanks.html",
    form: "#survey-form",
    script: "thanks.js",
    fill: async (page: Page) => {
      await page.locator("#survey-form input[type=checkbox]").first().check();
    },
  },
] as const;

for (const formCase of blockedScriptCases) {
  test(`blocked ${formCase.form} cannot turn form submission into a URL query`, async ({
    page,
  }) => {
    const requests: Request[] = [];
    await page.route("**/*", async (route) => {
      const requestUrl = new URL(route.request().url());
      if (requestUrl.pathname.endsWith(formCase.script)) {
        await route.abort();
        return;
      }
      if (requestUrl.toString() === relayUrl) {
        requests.push(route.request());
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ result: "ok" }),
        });
        return;
      }
      if (
        requestUrl.hostname !== "127.0.0.1" &&
        requestUrl.hostname !== "localhost"
      ) {
        await route.abort();
        return;
      }
      await route.continue();
    });
    const response = await page.goto(formCase.path);
    expect(response?.status()).toBe(200);
    const beforeSubmit = page.url();
    await formCase.fill(page);
    await page.locator(formCase.form).evaluate((form) => {
      (form as HTMLFormElement).requestSubmit();
    });
    await page.waitForTimeout(100);
    expect(page.url()).toBe(beforeSubmit);
    expect(requests).toHaveLength(0);
  });
}
