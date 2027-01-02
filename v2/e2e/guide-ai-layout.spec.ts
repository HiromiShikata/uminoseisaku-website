import { expect, test } from "@playwright/test";

const relay =
  "https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec";
const slots = [1, 2, 3, 4].map((day) => ({
  start: `2027-01-0${day + 4}T04:00:00.000Z`,
  end: `2027-01-0${day + 4}T04:30:00.000Z`,
}));
const viewports = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
];
const widths = [360, 390, 768, 1440];
const titleWords = [
  "中小企業が",
  "生成AIを",
  "業務に",
  "組み込む",
  "手順と",
  "費用の",
  "目安",
];

test("keeps the lead form in the first viewport and prevents horizontal overflow", async ({
  page,
}) => {
  await page.route("**/*", async (route) => {
    if (route.request().url().startsWith("http://127.0.0.1"))
      return route.continue();
    await route.abort();
  });
  await page.goto("/guide/ai/");
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    for (const selector of [
      "#company",
      "#name",
      "#email",
      "#consent",
      "#lead-submit",
    ]) {
      const box = await page.locator(selector).boundingBox();
      expect(box?.y).toBeGreaterThanOrEqual(0);
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(
        viewport.height,
      );
    }
  }
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);
  }
});

test("keeps every title word on one line at each width", async ({ page }) => {
  await page.route("**/*", async (route) => {
    if (route.request().url().startsWith("http://127.0.0.1"))
      return route.continue();
    await route.abort();
  });
  await page.goto("/guide/ai/");
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const word of titleWords) {
      const lines = await page.evaluate((text) => {
        const heading = document.querySelector("h1");
        const walker = document.createTreeWalker(
          heading!,
          NodeFilter.SHOW_TEXT,
        );
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const index = node.textContent?.indexOf(text) ?? -1;
          if (index < 0) continue;
          const range = document.createRange();
          range.setStart(node, index);
          range.setEnd(node, index + text.length);
          return new Set(
            Array.from(range.getClientRects()).map((rect) =>
              Math.round(rect.top),
            ),
          ).size;
        }
        return -1;
      }, word);
      expect(lines, `${word} at ${width}px`).toBe(1);
    }
  }
});

test("keeps the weekday booking buttons in the first viewport without horizontal overflow", async ({
  page,
}) => {
  await page.route("**/*", async (route) => {
    if (route.request().url().startsWith("http://127.0.0.1"))
      return route.continue();
    if (route.request().url().startsWith(relay))
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          status: 200,
          offeredWeek: { from: "2027-01-04", to: "2027-01-08" },
          slots,
        }),
      });
    await route.abort();
  });
  await page.addInitScript(() =>
    sessionStorage.setItem(
      "uminoLeadSession",
      JSON.stringify({
        sessionId: "fixture-session",
        bookingToken: "fixture-booking-token",
        company: "テスト株式会社",
        name: "山田太郎",
        email: "taro@example.com",
      }),
    ),
  );
  await page.goto("/guide/ai/thanks.html");
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await expect(page.locator("button[data-slot]")).toHaveCount(slots.length);
    for (const button of await page.locator("button[data-slot]").all()) {
      const box = await button.boundingBox();
      expect(box?.y).toBeGreaterThanOrEqual(0);
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(
        viewport.height,
      );
    }
  }
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);
  }
});

test("shows the booking page link to a direct visitor without an application", async ({
  page,
}) => {
  await page.route("**/*", async (route) => {
    if (route.request().url().startsWith("http://127.0.0.1"))
      return route.continue();
    await route.abort();
  });
  await page.goto("/guide/ai/thanks.html");
  await expect(
    page.locator(
      "a.slot-button[href='https://calendar.app.google/ToZgJyJXy7GNN57M6']",
    ),
  ).toHaveCount(1);
  await expect(page.locator("a.slot-button")).toHaveText(
    "空き時刻を見て予約する",
  );
  await expect(page.locator("button[data-slot]")).toHaveCount(0);
});

test("matches the fallback booking button to the available slot button at mobile and desktop widths", async ({
  page,
}) => {
  test.setTimeout(550000);
  let slotsFail = false;
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (url.startsWith("http://127.0.0.1")) return route.continue();
    if (url.includes("script.google.com/macros/s/"))
      return route.fulfill({
        status: slotsFail ? 500 : 200,
        contentType: "application/json",
        headers: { "access-control-allow-origin": "*" },
        body: JSON.stringify(
          slotsFail
            ? { status: 500 }
            : {
                status: 200,
                offeredWeek: { from: "2027-01-04", to: "2027-01-08" },
                slots: [slots[0]],
              },
        ),
      });
    await route.abort();
  });
  await page.addInitScript(() =>
    sessionStorage.setItem(
      "uminoLeadSession",
      JSON.stringify({
        sessionId: "s",
        bookingToken: "fixture-booking-token",
        company: "c",
        name: "n",
        email: "a@example.com",
      }),
    ),
  );

  const captureButtonAppearance = async (
    viewport: (typeof viewports)[number],
  ) => {
    slotsFail = false;
    await page.setViewportSize(viewport);
    await page.goto("/guide/ai/thanks.html");
    await expect(page.locator("button.slot-button")).toHaveCount(1, {
      timeout: 120000,
    });
    return page.locator("button.slot-button").evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        width: element.getBoundingClientRect().width,
        minHeight: style.minHeight,
        border: style.border,
        backgroundColor: style.backgroundColor,
        color: style.color,
      };
    });
  };

  for (const viewport of viewports) {
    const slotAppearance = await captureButtonAppearance(viewport);
    slotsFail = true;
    await page.goto("/guide/ai/thanks.html");
    const fallback = page.locator("a.slot-button");
    await expect(fallback).toHaveText("空き時刻を見て予約する", {
      timeout: 120000,
    });
    const fallbackAppearance = await fallback.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        width: element.getBoundingClientRect().width,
        minHeight: style.minHeight,
        border: style.border,
        backgroundColor: style.backgroundColor,
        color: style.color,
      };
    });
    expect(fallbackAppearance).toEqual(slotAppearance);
  }
});

test("keeps the thank-you content within 720px at desktop width", async ({
  page,
}) => {
  await page.route("**/*", async (route) => {
    if (route.request().url().startsWith("http://127.0.0.1"))
      return route.continue();
    await route.abort();
  });
  await page.goto("/guide/ai/thanks.html");
  await page.setViewportSize({ width: 1440, height: 900 });
  const width = await page
    .locator(".thanks-container")
    .evaluate((element) => element.getBoundingClientRect().width);
  expect(width).toBeLessThanOrEqual(720);
});

test("places the application guide image left of the contents list on desktop and stacks them on phones", async ({
  page,
}) => {
  await page.route("**/*", async (route) => {
    if (route.request().url().startsWith("http://127.0.0.1"))
      return route.continue();
    await route.abort();
  });
  await page.goto("/guide/ai/");
  const section = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "資料の内容" }) });
  await page.setViewportSize({ width: 1440, height: 900 });
  const desktop = await Promise.all([
    section.locator(".guide-figure").boundingBox(),
    section.locator("ol").boundingBox(),
  ]);
  expect(desktop[0]).not.toBeNull();
  expect(desktop[1]).not.toBeNull();
  expect(desktop[0]!.x + desktop[0]!.width).toBeLessThanOrEqual(desktop[1]!.x);
  await page.setViewportSize({ width: 390, height: 844 });
  const mobile = await Promise.all([
    section.locator(".guide-figure").boundingBox(),
    section.locator("ol").boundingBox(),
  ]);
  expect(mobile[1]!.y).toBeGreaterThanOrEqual(mobile[0]!.y + mobile[0]!.height);
});

test("places the preparation message directly below its title", async ({
  page,
}) => {
  await page.route("**/*", async (route) => {
    if (route.request().url().startsWith("http://127.0.0.1"))
      return route.continue();
    await route.abort();
  });
  await page.goto("/guide/ai/thanks.html");
  const title = page.getByRole("heading", {
    name: "資料準備中です。",
    exact: true,
  });
  const message = page.getByText("準備完了まで少々お待ちください。", {
    exact: true,
  });
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    const titleBox = await title.boundingBox();
    const messageBox = await message.boundingBox();
    expect(titleBox).not.toBeNull();
    expect(messageBox).not.toBeNull();
    if (!titleBox || !messageBox) continue;
    expect(
      messageBox.y,
      `message below title at ${viewport.width}px`,
    ).toBeGreaterThanOrEqual(titleBox.y + titleBox.height);
    expect(
      Math.abs(messageBox.x - titleBox.x),
      `left edges aligned at ${viewport.width}px`,
    ).toBeLessThanOrEqual(1);
  }
});

test("keeps every line of the survey heading longer than one character at phone width", async ({
  page,
}) => {
  await page.route("**/*", async (route) => {
    if (route.request().url().startsWith("http://127.0.0.1"))
      return route.continue();
    await route.abort();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/guide/ai/thanks.html");

  const lines = await page
    .getByRole("heading", { name: "いま、どのようなことでお悩みですか" })
    .evaluate((heading) => {
      const textNode = Array.from(heading.childNodes).find(
        (node) => node.nodeType === Node.TEXT_NODE,
      );
      if (!textNode || !textNode.textContent) return [];
      const lineCharacters = new Map<number, string[]>();
      for (let index = 0; index < textNode.textContent.length; index += 1) {
        const range = document.createRange();
        range.setStart(textNode, index);
        range.setEnd(textNode, index + 1);
        const top = Math.round(range.getBoundingClientRect().top);
        const characters = lineCharacters.get(top) ?? [];
        characters.push(textNode.textContent[index]);
        lineCharacters.set(top, characters);
      }
      return [...lineCharacters.entries()]
        .sort(([firstTop], [secondTop]) => firstTop - secondTop)
        .map(([, characters]) => characters.join(""));
    });

  expect(lines.length).toBeGreaterThan(0);
  for (const line of lines) {
    expect(line.length, `heading line "${line}"`).toBeGreaterThan(1);
  }
});

test("keeps the preparation heading-to-text gap equal to the other heading-to-text gap at desktop width", async ({
  page,
}) => {
  await page.route("**/*", async (route) => {
    if (route.request().url().startsWith("http://127.0.0.1"))
      return route.continue();
    await route.abort();
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/guide/ai/thanks.html");

  const headingToTextGap = async (heading: ReturnType<typeof page.locator>) => {
    const headingBox = await heading.boundingBox();
    const textBox = await heading
      .locator("xpath=following-sibling::*[1]")
      .boundingBox();
    expect(headingBox).not.toBeNull();
    expect(textBox).not.toBeNull();
    if (!headingBox || !textBox) return Number.NaN;
    return textBox.y - (headingBox.y + headingBox.height);
  };

  const preparationGap = await headingToTextGap(
    page.getByRole("heading", { name: "資料準備中です。", exact: true }),
  );
  const consultationGap = await headingToTextGap(
    page.getByRole("heading", {
      name: "無料相談（30分・オンライン）",
      exact: true,
    }),
  );

  expect(Math.abs(preparationGap - consultationGap)).toBeLessThanOrEqual(1);
});

test("keeps the guide document inside the viewport at every supported width", async ({
  page,
}) => {
  await page.route("**/*", async (route) => {
    if (route.request().url().startsWith("http://127.0.0.1"))
      return route.continue();
    await route.abort();
  });
  await page.goto("/guide/ai/guide-7k2f9.html");
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true);
  }
});

test("keeps guide document table cells readable on a 390px viewport", async ({
  page,
}) => {
  await page.route("**/*", async (route) => {
    if (route.request().url().startsWith("http://127.0.0.1"))
      return route.continue();
    await route.abort();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/guide/ai/guide-7k2f9.html", {
    waitUntil: "commit",
  });
  await expect(page.locator("table").first()).toBeVisible();

  const tableCells = await page.evaluate(() =>
    Array.from(document.querySelectorAll("table th, table td")).map((cell) => {
      const fontSize = Number.parseFloat(getComputedStyle(cell).fontSize);
      const text = cell.textContent?.replace(/\s+/g, "").trim() ?? "";
      return {
        text,
        widthInEm: cell.clientWidth / fontSize,
        contentOverflows: cell.scrollWidth > cell.clientWidth + 1,
      };
    }),
  );

  for (const cell of tableCells) {
    if (cell.text.length >= 4)
      expect(cell.widthInEm, `table cell: ${cell.text}`).toBeGreaterThanOrEqual(
        3,
      );
    if (cell.text.length >= 10)
      expect(cell.widthInEm, `table cell: ${cell.text}`).toBeGreaterThanOrEqual(
        7,
      );
    expect(cell.contentOverflows, `table cell: ${cell.text}`).toBe(false);
  }
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
          document.documentElement.clientWidth + 1 &&
        document.body.scrollWidth <= document.documentElement.clientWidth + 1,
    ),
  ).toBe(true);
});
