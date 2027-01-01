import { expect, test, type Page, type Request } from "@playwright/test";

const relayUrl =
  "https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions";
const successText =
  "お申し込みありがとうございます。担当の者からメールでご連絡します。";
const errorText = "contact@uminoseisaku.com";

const contrastRatio = (foreground: string, background: string) => {
  const parse = (value: string) => {
    const channels = value.match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    return channels.slice(0, 3).map((channel) => {
      const normalized = channel / 255;
      return normalized <= 0.03928
        ? normalized / 12.92
        : ((normalized + 0.055) / 1.055) ** 2.4;
    });
  };
  const foregroundLuminance = parse(foreground).reduce(
    (sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index],
    0,
  );
  const backgroundLuminance = parse(background).reduce(
    (sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index],
    0,
  );
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);
  return (lighter + 0.05) / (darker + 0.05);
};

const guardBrowserTraffic = async (
  page: Page,
  requests: Request[],
  relayResult: "ok" | "error" = "ok",
) => {
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.toString() === relayUrl) {
      requests.push(route.request());
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ result: relayResult }),
      });
      return;
    }
    if (
      url.hostname !== "127.0.0.1" &&
      url.hostname !== "localhost" &&
      !url.hostname.endsWith("google-analytics.com") &&
      !url.hostname.endsWith("googletagmanager.com")
    ) {
      await route.abort();
      return;
    }
    await route.continue();
  });
};

const openPartnerPageFromFooter = async (page: Page) => {
  await page.goto("/about.html");
  await page.getByRole("link", { name: "紹介パートナー募集" }).click();
  await expect(page).toHaveURL(/\/partner\/$/);
  await expect(page.locator("h1")).toHaveText("紹介パートナー・代理店の募集");
};

const fillForm = async (page: Page) => {
  await page.locator('input[name="company"]').fill("Example Company");
  await page.locator('input[name="name"]').fill("Alex Example");
  await page.locator('input[name="email"]').fill("alex@example.test");
  await page.locator('input[name="phone"]').fill("0000000000");
  await page.locator('textarea[name="detail"]').fill("Example inquiry");
  await page.locator('input[name="consent"]').check();
};

test("renders the partner page structure and responsive layout", async ({
  page,
}) => {
  const requests: Request[] = [];
  await guardBrowserTraffic(page, requests);
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await openPartnerPageFromFooter(page);
    const hero = page.locator("section.pr-hero");
    const heroGeometry = await hero.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, width: rect.width };
    });
    expect(heroGeometry.left).toBe(0);
    expect(heroGeometry.width).toBe(viewport.width);
    const heroColors = await hero.evaluate((element) => {
      const background = getComputedStyle(element).backgroundColor;
      return [...element.querySelectorAll(".pr-hero-points li")].map(
        (item) => ({
          color: getComputedStyle(item).color,
          background,
          text: item.textContent?.trim(),
        }),
      );
    });
    expect(heroColors).toHaveLength(4);
    for (const item of heroColors) {
      expect(item.text).not.toBe("");
      expect(contrastRatio(item.color, item.background)).toBeGreaterThanOrEqual(
        4.5,
      );
    }
    expect(
      await page
        .locator("html")
        .evaluate((documentElement) => documentElement.scrollWidth),
    ).toBe(viewport.width);
  }
  expect(requests).toHaveLength(0);
});

test("renders item labels, fee table, roles, and FAQ spacing", async ({
  page,
}) => {
  await guardBrowserTraffic(page, []);
  await openPartnerPageFromFooter(page);
  const sectionItems = (heading: string) =>
    page
      .locator("section.pr-section")
      .filter({ has: page.getByRole("heading", { name: heading }) })
      .locator("li");
  const labelItems = page.locator(".pr-hero-points li");
  const allLabelItems = labelItems
    .or(sectionItems("対象のご相談"))
    .or(sectionItems("お申し込みからお支払いまで"))
    .or(sectionItems("条件"));
  await expect(allLabelItems).toHaveCount(16);
  for (let index = 0; index < 16; index += 1) {
    const item = allLabelItems.nth(index);
    await expect(item.locator(":scope > .pr-label")).toHaveCount(1);
    await expect(item.locator(":scope > .pr-text")).toHaveCount(1);
    await expect(item.locator(":scope > span")).toHaveCount(2);
    await expect(item.locator(":scope > .pr-label")).not.toContainText(":");
    await expect(item).not.toContainText(":");
    const positions = await item.evaluate((element) => {
      const label = element.querySelector(".pr-label")!.getBoundingClientRect();
      const text = element.querySelector(".pr-text")!.getBoundingClientRect();
      return {
        labelBottom: label.bottom,
        textTop: text.top,
        labelWeight: Number.parseInt(
          getComputedStyle(element.querySelector(".pr-label")!).fontWeight,
          10,
        ),
      };
    });
    expect(positions.textTop).toBeGreaterThanOrEqual(positions.labelBottom);
    expect(positions.labelWeight).toBeGreaterThanOrEqual(600);
  }
  const feeTable = page.locator("table.pr-fee-table");
  await expect(feeTable).toBeVisible();
  await expect(feeTable.locator("tbody tr")).toHaveCount(3);
  for (let row = 0; row < 3; row += 1) {
    const cells = feeTable.locator("tbody tr").nth(row).locator("td");
    await expect(cells).toHaveCount(2);
    expect(
      await cells.nth(0).evaluate((cell) => getComputedStyle(cell).textAlign),
    ).toBe("right");
    expect(
      await cells.nth(1).evaluate((cell) => getComputedStyle(cell).textAlign),
    ).toBe("right");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(feeTable).toHaveCSS("display", "table");
  expect(
    await feeTable
      .locator("tbody tr")
      .first()
      .evaluate((row) => {
        const cells = [...row.children] as HTMLElement[];
        return cells.every(
          (cell) => getComputedStyle(cell).display === "table-cell",
        );
      }),
  ).toBe(true);
  const roles = page.locator("div.pr-roles > div.pr-role");
  await expect(page.locator("table.pr-roles-table")).toHaveCount(0);
  await expect(roles).toHaveCount(2);
  await expect(roles.nth(0).locator("h3")).toHaveText("紹介パートナー");
  await expect(roles.nth(1).locator("h3")).toHaveText("海野制作株式会社");
  await expect(roles.nth(0).locator("li")).toHaveCount(2);
  await expect(roles.nth(1).locator("li")).toHaveCount(3);
  await expect(roles.nth(0).locator("ul")).toHaveCount(1);
  await expect(roles.nth(1).locator("ul")).toHaveCount(1);
  await expect(page.locator(".pr-roles *:empty")).toHaveCount(0);
  const faq = page.locator("dl.pr-faq");
  const gaps = await faq.evaluate((element) => {
    const children = [...element.children] as HTMLElement[];
    return children.slice(0, -1).map((child, index) => {
      const next = children[index + 1];
      return {
        current: child.tagName,
        next: next.tagName,
        gap:
          next.getBoundingClientRect().top -
          child.getBoundingClientRect().bottom,
      };
    });
  });
  expect(
    gaps
      .filter((gap) => gap.current === "DT" && gap.next === "DD")
      .every((gap) => gap.gap >= 4),
  ).toBe(true);
  expect(
    gaps
      .filter((gap) => gap.current === "DD" && gap.next === "DT")
      .every((gap) => gap.gap >= 16),
  ).toBe(true);
});

test("validates partner form and displays relay success and failure", async ({
  page,
}) => {
  const requests: Request[] = [];
  await guardBrowserTraffic(page, requests);
  await openPartnerPageFromFooter(page);
  await page.locator("#partner-submit").scrollIntoViewIfNeeded();
  await page.locator("#partner-submit").click();
  await expect(page.locator("#partner-status")).toBeHidden();
  expect(requests).toHaveLength(0);
  await page.locator('input[name="company"]').fill("Example Company");
  await page.locator('input[name="name"]').fill("Alex Example");
  await page.locator('input[name="email"]').fill("alex@example.test");
  await page.locator("#partner-submit").click();
  await expect(page.locator("#partner-status")).toBeHidden();
  expect(requests).toHaveLength(0);
  await fillForm(page);
  await page.locator("#partner-submit").scrollIntoViewIfNeeded();
  await page.locator("#partner-submit").click();
  await expect(page.locator("#partner-status")).toContainText(successText);
  await expect(page.locator("#partner-error")).toBeHidden();
  expect(requests).toHaveLength(1);
  await expect
    .poll(() => page.evaluate(() => JSON.stringify(window.dataLayer)))
    .toContain("partner-inquiry");

  const failureRequests: Request[] = [];
  await page.unroute("**/*");
  await guardBrowserTraffic(page, failureRequests, "error");
  await page.reload();
  await fillForm(page);
  await page.locator('input[name="company"]').fill("Retained Company");
  await page.locator("#partner-submit").scrollIntoViewIfNeeded();
  await page.locator("#partner-submit").click();
  await expect(page.locator("#partner-error")).toContainText(errorText);
  await expect(page.locator("#partner-submit")).toBeEnabled();
  await expect(page.locator('input[name="company"]')).toHaveValue(
    "Retained Company",
  );
  await expect(page.locator('input[name="name"]')).toHaveValue("Alex Example");
  await expect(page.locator('input[name="email"]')).toHaveValue(
    "alex@example.test",
  );
  await expect(page.locator('input[name="phone"]')).toHaveValue("0000000000");
  await expect(page.locator('textarea[name="detail"]')).toHaveValue(
    "Example inquiry",
  );
  await expect(page.locator('input[name="consent"]')).toBeChecked();
  expect(failureRequests).toHaveLength(1);
});
