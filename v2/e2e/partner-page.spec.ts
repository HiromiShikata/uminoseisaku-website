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
  const conditions = sectionItems("条件");
  await expect(
    conditions.filter({ hasText: "対象外のご紹介" }).locator(".pr-label"),
  ).toHaveText("対象外のご紹介");
  await expect(
    conditions.filter({ hasText: "対象外のご紹介" }).locator(".pr-text"),
  ).toHaveText(
    "ご紹介の日より前に、当社とお取引、商談、お問い合わせのあるお客様と、ほかの方からご紹介いただいたお客様",
  );
  await expect(conditions.filter({ hasText: "その他の条件" })).toHaveCount(0);
  await expect(
    conditions
      .filter({ hasText: "お客様から代金をいただけないとき" })
      .locator(".pr-text"),
  ).toHaveText(
    "代金をいただけないことが確定した場合、その代金に対応する紹介料はお支払いの対象外とし、お支払い済みの分はご返還いただきます。",
  );
  const feeSection = page
    .locator("section.pr-section")
    .filter({ has: page.getByRole("heading", { name: "紹介料" }) });
  expect((await feeSection.locator("p").allTextContents()).join("")).toBe(
    "月額のご契約は、初期費用と最低契約期間分の月額の合計を成約金額として計算し、一括でお支払いします。消費税は、適格請求書発行事業者の登録をされている場合に加算します。",
  );
  const consultationFaq = page.locator("dl.pr-faq");
  const consultationQuestion = consultationFaq.locator("dt", {
    hasText: "相談の段階のお客様も紹介できますか。",
  });
  await expect(consultationQuestion.locator("+ dd")).toHaveText(
    "ご紹介いただけます。お客様の最初のご相談は、1時間まで無料です。",
  );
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
  const rolesTable = page.locator("table.pr-roles-table");
  await expect(rolesTable).toHaveCount(1);
  await expect(rolesTable.locator("thead tr")).toHaveCount(1);
  await expect(rolesTable.locator("thead th")).toHaveCount(2);
  await expect(rolesTable.locator("thead th").nth(0)).toHaveText(
    "紹介パートナー",
  );
  await expect(rolesTable.locator("thead th").nth(1)).toHaveText(
    "海野制作株式会社",
  );
  await expect(rolesTable.locator("tbody tr")).toHaveCount(1);
  const roleCells = rolesTable.locator("tbody tr").locator("td");
  await expect(roleCells).toHaveCount(2);
  await expect(roleCells.nth(0).locator("ul")).toHaveCount(1);
  await expect(roleCells.nth(0).locator("li")).toHaveCount(2);
  expect(await roleCells.nth(0).locator("li").allTextContents()).toEqual([
    "お客様の同意を得る",
    "会社名、ご担当者の連絡先、ご相談の概要をメールで知らせる",
  ]);
  await expect(roleCells.nth(1).locator("ul")).toHaveCount(1);
  await expect(roleCells.nth(1).locator("li")).toHaveCount(3);
  expect(await roleCells.nth(1).locator("li").allTextContents()).toEqual([
    "商談とお見積もり",
    "お客様とのご契約",
    "開発、納品、納品後の対応",
  ]);
  expect(
    await roleCells.evaluateAll((cells) =>
      cells.every((cell) => cell.textContent?.trim() !== ""),
    ),
  ).toBe(true);
  for (const viewport of [390, 1440]) {
    await page.setViewportSize({ width: viewport, height: 900 });
    const roleGeometry = await rolesTable.evaluate((table) => {
      const cells = [...table.querySelectorAll("tbody td")].map((cell) => {
        const rect = cell.getBoundingClientRect();
        return { left: rect.left, right: rect.right, top: rect.top };
      });
      return {
        cells,
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
        tableWidth: table.getBoundingClientRect().width,
      };
    });
    expect(roleGeometry.cells).toHaveLength(2);
    expect(roleGeometry.cells[0].top).toBe(roleGeometry.cells[1].top);
    expect(roleGeometry.cells[0].left).not.toBe(roleGeometry.cells[1].left);
    expect(roleGeometry.cells.every((cell) => cell.right <= viewport)).toBe(
      true,
    );
    expect(roleGeometry.tableWidth).toBeLessThanOrEqual(viewport);
    expect(roleGeometry.documentWidth).toBe(viewport);
    const roleTextStyles = await rolesTable
      .locator("th, td, li")
      .evaluateAll((elements) =>
        elements.map((element) => {
          let parent: Element | null = element;
          let background = "rgb(255, 255, 255)";
          while (parent) {
            const backgroundColor = getComputedStyle(parent).backgroundColor;
            if (
              backgroundColor !== "transparent" &&
              !backgroundColor.endsWith(", 0)")
            ) {
              background = backgroundColor;
              break;
            }
            parent = parent.parentElement;
          }
          const style = getComputedStyle(element);
          return {
            background,
            color: style.color,
            fontSize: Number.parseFloat(style.fontSize),
          };
        }),
      );
    for (const text of roleTextStyles) {
      expect(text.fontSize).toBeGreaterThanOrEqual(16);
      expect(contrastRatio(text.color, text.background)).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  }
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

test("aligns the hero point labels with the heading at each viewport", async ({
  page,
}) => {
  await guardBrowserTraffic(page, []);
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await openPartnerPageFromFooter(page);
    const geometry = await page.locator("section.pr-hero").evaluate((hero) => {
      const heading = hero.querySelector("h1")!;
      const headingRange = document.createRange();
      headingRange.selectNodeContents(heading);
      const headingLeft = headingRange.getBoundingClientRect().left;
      const items = [...hero.querySelectorAll(".pr-hero-points li")].map(
        (item) => {
          const label = item
            .querySelector(".pr-label")!
            .getBoundingClientRect();
          const rect = item.getBoundingClientRect();
          return { left: label.left, top: rect.top, right: rect.right };
        },
      );
      return {
        headingLeft,
        items,
        scrollWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
      };
    });
    const firstColumnLeft = Math.min(
      ...geometry.items.map((item) => item.left),
    );
    expect(
      Math.abs(firstColumnLeft - geometry.headingLeft),
    ).toBeLessThanOrEqual(1);
    expect(geometry.scrollWidth).toBe(geometry.viewportWidth);
    expect(
      geometry.items.every((item) => item.right <= geometry.viewportWidth),
    ).toBe(true);
    if (viewport.width === 1440) {
      expect(new Set(geometry.items.map((item) => item.top)).size).toBe(1);
      expect(new Set(geometry.items.map((item) => item.left)).size).toBe(4);
    } else {
      expect(
        new Set(geometry.items.map((item) => item.left)).size,
      ).toBeLessThanOrEqual(2);
    }
  }
});

test("keeps partner section body text readable and labels distinct", async ({
  page,
}) => {
  await guardBrowserTraffic(page, []);
  await page.setViewportSize({ width: 390, height: 844 });
  await openPartnerPageFromFooter(page);
  const textStyles = await page
    .locator("section.pr-section")
    .evaluateAll((sections) => {
      const bodyColor = getComputedStyle(document.body).color;
      const elements = [
        ...document.querySelectorAll(
          "section.pr-section li .pr-text, section.pr-section p, section.pr-section td, section.pr-section dt, section.pr-section dd, section.pr-section label",
        ),
      ];
      return {
        bodyColor,
        bodyTexts: elements.map((element) => ({
          fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
          color: getComputedStyle(element).color,
        })),
        labels: sections.flatMap((section) =>
          [...section.querySelectorAll(".pr-label")].map((element) => {
            const style = getComputedStyle(element);
            return {
              fontSize: Number.parseFloat(style.fontSize),
              fontWeight: Number.parseInt(style.fontWeight, 10),
              color: style.color,
            };
          }),
        ),
      };
    });
  expect(textStyles.bodyTexts.length).toBeGreaterThan(0);
  for (const text of textStyles.bodyTexts) {
    expect(text.fontSize).toBeGreaterThanOrEqual(16);
    expect(text.color).toBe(textStyles.bodyColor);
  }
  expect(textStyles.labels.length).toBeGreaterThan(0);
  for (const label of textStyles.labels) {
    expect(label.fontSize).toBeGreaterThanOrEqual(16);
    expect(label.fontWeight).toBeGreaterThanOrEqual(600);
    expect(label.color).toBe(textStyles.bodyColor);
  }
  const feeHeaderStyles = await page
    .locator("table.pr-fee-table th")
    .evaluateAll((headers) =>
      headers.map((header) => {
        const foreground = getComputedStyle(header).color;
        let element: Element | null = header;
        let background = "rgba(255, 255, 255, 1)";
        while (element) {
          const backgroundColor = getComputedStyle(element).backgroundColor;
          const alpha = backgroundColor.match(
            /rgba?\([^,]+,[^,]+,[^,]+(?:,\s*([\d.]+))?\)/,
          )?.[1];
          if (backgroundColor !== "transparent" && alpha !== "0") {
            background = backgroundColor;
            break;
          }
          element = element.parentElement;
        }
        return { foreground, background };
      }),
    );
  expect(feeHeaderStyles.length).toBeGreaterThan(0);
  for (const header of feeHeaderStyles) {
    expect(
      contrastRatio(header.foreground, header.background),
    ).toBeGreaterThanOrEqual(4.5);
  }
});

test("styles optional form markers consistently with required markers", async ({
  page,
}) => {
  await guardBrowserTraffic(page, []);
  await openPartnerPageFromFooter(page);
  const markerStyles = await page
    .locator("#partner-form label span")
    .evaluateAll((markers) =>
      markers.map((marker) => {
        const style = getComputedStyle(marker);
        const rect = marker.getBoundingClientRect();
        return {
          text: marker.textContent?.trim(),
          backgroundColor: style.backgroundColor,
          color: style.color,
          borderColor: style.borderColor,
          borderStyle: style.borderStyle,
          borderTopWidth: style.borderTopWidth,
          borderRightWidth: style.borderRightWidth,
          borderBottomWidth: style.borderBottomWidth,
          borderLeftWidth: style.borderLeftWidth,
          fontSize: style.fontSize,
          height: rect.height,
          verticalAlign: style.verticalAlign,
        };
      }),
    );
  const optionalMarkers = markerStyles.filter(({ text }) => text === "任意");
  const requiredMarkers = markerStyles.filter(({ text }) => text === "必須");
  expect(optionalMarkers).toHaveLength(2);
  expect(requiredMarkers.length).toBeGreaterThan(0);
  for (const marker of optionalMarkers) {
    expect(marker.backgroundColor).toBe("rgb(255, 255, 255)");
    expect(
      contrastRatio(marker.color, marker.backgroundColor),
    ).toBeGreaterThanOrEqual(4.5);
    expect(marker.borderStyle).toBe("solid");
    expect(marker.borderColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(marker.borderColor).not.toBe("rgb(255, 255, 255)");
    expect(marker.borderTopWidth).toBe("1px");
    expect(marker.borderRightWidth).toBe("1px");
    expect(marker.borderBottomWidth).toBe("1px");
    expect(marker.borderLeftWidth).toBe("1px");
    for (const requiredMarker of requiredMarkers) {
      expect(marker.fontSize).toBe(requiredMarker.fontSize);
      expect(
        Math.abs(marker.height - requiredMarker.height),
      ).toBeLessThanOrEqual(1);
      expect(marker.verticalAlign).toBe(requiredMarker.verticalAlign);
    }
  }
  for (const marker of requiredMarkers) {
    expect(marker.backgroundColor).not.toBe("rgb(255, 255, 255)");
  }
});

test("validates partner form and displays relay success and failure", async ({
  page,
}) => {
  const requests: Request[] = [];
  await guardBrowserTraffic(page, requests);
  await openPartnerPageFromFooter(page);
  await page.locator("#partner-submit").scrollIntoViewIfNeeded();
  const optionalPhoneLabel = page.locator('label[for="phone"]');
  await expect(optionalPhoneLabel).toHaveText("電話番号 任意");
  await expect(optionalPhoneLabel.locator("span")).toHaveCount(1);
  await expect(optionalPhoneLabel.locator("span")).toHaveText("任意");
  const optionalDetailLabel = page.locator('label[for="detail"]');
  await expect(optionalDetailLabel).toHaveText(
    "ご紹介いただけそうなお客様やご相談の内容 任意",
  );
  await expect(optionalDetailLabel.locator("span")).toHaveCount(1);
  await expect(optionalDetailLabel.locator("span")).toHaveText("任意");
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
  await expect(page.locator("#partner-status")).toBeVisible();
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
  await expect(page.locator("#partner-error")).toBeVisible();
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

test("keeps partner submission disabled until the form script loads", async ({
  page,
}) => {
  const requests: Request[] = [];
  await guardBrowserTraffic(page, requests);
  let releaseScript!: () => void;
  const scriptLoaded = new Promise<void>((resolve) => {
    releaseScript = resolve;
  });
  await page.route(/inquiry-form\.js/, async (route) => {
    await scriptLoaded;
    await route.continue();
  });
  await page.goto("/partner/", { waitUntil: "commit" });
  await expect(page.locator("#partner-submit")).toBeVisible();
  await expect(page.locator("#partner-submit")).toBeDisabled();
  releaseScript();
  await expect(page.locator("#partner-submit")).toBeEnabled();
  await fillForm(page);
  await page.locator("#partner-submit").click();
  await expect(page.locator("#partner-status")).toBeVisible();
  expect(requests).toHaveLength(1);
});
