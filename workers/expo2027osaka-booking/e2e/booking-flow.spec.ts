import { expect, test, type Locator, type Page } from "@playwright/test";
import { issueTicketCode, maxTicketSerial } from "../src/domain/ticket-code.ts";

const requireEnv = (name: string): string => {
  const value = process.env[name];
  if (value === undefined || value.length === 0) {
    throw new Error(
      `${name} is required: set it to the running environment's base URL or test value before running this spec`,
    );
  }
  return value;
};

const pageBaseUrl = requireEnv("PAGE_BASE_URL");
const bookingApiBaseUrl = requireEnv("BOOKING_API_BASE_URL");
const ticketSigningKey = requireEnv("TICKET_SIGNING_KEY");

const freshTicketCode = async (): Promise<string> =>
  issueTicketCode({
    issuedAtEpochSeconds: Math.floor(Date.now() / 1000),
    serial: Math.floor(Math.random() * maxTicketSerial) + 1,
    signingKey: ticketSigningKey,
  });

const invalidTicketCode = "INVALIDTICKET000000";
const desktopWidthPixels = 1280;
const narrowWidthPixels = 400;
const viewportHeightPixels = 900;
const fiveCardsPerRow = 5;
const applicantCount = 10;
const consentCheckboxName = /事例としてのご紹介への同意/;
const consentPriceLines = [
  "最初の3か月 月額 40,000円（税抜）",
  "その後 月額 80,000円（税抜）",
];
const regularPriceLines = ["月額 80,000円（税抜）"];
const bookingEmail = `invitee-${Date.now()}@example.com`;

const ticketPageUrl = (ticketCode: string): string =>
  `${pageBaseUrl}/?ticket=${ticketCode}`;

const applicantCards = (page: Page): Locator =>
  page.locator('[data-testid="applicant-card"]');
const priceLines = (page: Page): Locator =>
  page.locator('[data-testid="price-line"]');
const selectedApplicantPanel = (page: Page): Locator =>
  page.locator('[data-testid="selected-applicant-panel"]');
const dateTimeSection = (page: Page): Locator =>
  page.locator('[data-testid="date-time-section"]');
const countdownBar = (page: Page): Locator =>
  page.locator('[data-testid="countdown-bar"]');
const dayChips = (page: Page): Locator =>
  page.locator('[data-testid="day-chip"]');
const minimumGapPixels = 8;

const openTicketPage = async (
  page: Page,
  width: number,
  ticketCode: string,
): Promise<void> => {
  await page.setViewportSize({ width, height: viewportHeightPixels });
  await page.goto(ticketPageUrl(ticketCode));
  await expect(countdownBar(page)).toBeVisible();
};

const openInvalidTicketPage = async (page: Page): Promise<void> => {
  await page.setViewportSize({
    width: desktopWidthPixels,
    height: viewportHeightPixels,
  });
  await page.goto(ticketPageUrl(invalidTicketCode));
};

const boxOf = async (
  locator: Locator,
): Promise<{ y: number; height: number }> =>
  locator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { y: rect.top + window.scrollY, height: rect.height };
  });

const selectApplicantAndSlot = async (page: Page): Promise<void> => {
  await applicantCards(page).first().click();
  await page.locator('[data-testid="slot-button"]').first().click();
};

test.describe("expo2027 booking flow at each viewport width", () => {
  for (const width of [narrowWidthPixels, desktopWidthPixels]) {
    test.describe(`viewport ${width}px`, () => {
      test("the ticket page shows ten applicant cards with a one-line pitch and the countdown bar", async ({
        page,
      }) => {
        await openTicketPage(page, width, await freshTicketCode());
        await expect(applicantCards(page)).toHaveCount(applicantCount);
        const pitches = applicantCards(page).locator(
          '[data-testid="applicant-pitch"]',
        );
        await expect(pitches).toHaveCount(applicantCount);
        const pitchHeights = await pitches.evaluateAll((elements) =>
          elements.map((element) => ({
            height: element.getBoundingClientRect().height,
            lineHeight: parseFloat(getComputedStyle(element).lineHeight),
          })),
        );
        for (const { height, lineHeight } of pitchHeights) {
          expect(Number.isFinite(lineHeight)).toBe(true);
          expect(height).toBeLessThanOrEqual(lineHeight * 2.5);
        }
        await expect(countdownBar(page)).toBeVisible();
      });

      test("choosing an applicant shows the panel directly above the date and time section and can be changed", async ({
        page,
      }) => {
        await openTicketPage(page, width, await freshTicketCode());
        await applicantCards(page).first().click();
        const panel = selectedApplicantPanel(page);
        await expect(panel).toBeVisible();
        const panelBox = await boxOf(panel);
        const dateTimeBox = await boxOf(dateTimeSection(page));
        expect(dateTimeBox.y).toBeGreaterThanOrEqual(
          panelBox.y + panelBox.height,
        );
        await panel.locator('[data-testid="change-applicant"]').click();
        await expect(applicantCards(page).first()).toBeVisible();
        await applicantCards(page).nth(1).click();
        await expect(panel).toBeVisible();
      });

      test("the consent checkbox is unchecked by default and the price line follows it", async ({
        page,
      }) => {
        await openTicketPage(page, width, await freshTicketCode());
        await selectApplicantAndSlot(page);
        const consent = page.getByRole("checkbox", {
          name: consentCheckboxName,
        });
        await expect(consent).not.toBeChecked();
        expect(await priceLines(page).allTextContents()).toEqual(
          regularPriceLines,
        );
        await consent.check();
        expect(await priceLines(page).allTextContents()).toEqual(
          consentPriceLines,
        );
        await consent.uncheck();
        expect(await priceLines(page).allTextContents()).toEqual(
          regularPriceLines,
        );
      });

      test("after booking the completion view shows the invited e-mail address", async ({
        page,
      }) => {
        await openTicketPage(page, width, await freshTicketCode());
        await selectApplicantAndSlot(page);
        await page.getByLabel("会社名").fill("株式会社テスト商事");
        await page.getByLabel("氏名").fill("テスト 太郎");
        await page.getByLabel("メールアドレス").fill(bookingEmail);
        await page.getByRole("checkbox", { name: consentCheckboxName }).check();
        await page.getByRole("button", { name: "予約する" }).click();
        await expect(
          page.locator('[data-testid="booking-completion"]'),
        ).toContainText(bookingEmail);
        await expect(
          page.locator('[data-testid="booking-completion"]'),
        ).toBeVisible();
        await expect(countdownBar(page)).not.toBeVisible();
      });

      test("each applicant pitch is shown in full without text truncation", async ({
        page,
      }) => {
        await openTicketPage(page, width, await freshTicketCode());
        const pitches = applicantCards(page).locator(
          '[data-testid="applicant-pitch"]',
        );
        await expect(pitches).toHaveCount(applicantCount);
        const truncation = await pitches.evaluateAll((elements) =>
          elements.map((element) => ({
            textOverflow: getComputedStyle(element).textOverflow,
            scrollWidth: element.scrollWidth,
            clientWidth: element.clientWidth,
          })),
        );
        for (const { textOverflow, scrollWidth, clientWidth } of truncation) {
          expect(textOverflow).not.toBe("ellipsis");
          expect(scrollWidth).toBe(clientWidth);
        }
      });

      test("the selected applicant panel shows the monthly fee and the half fee", async ({
        page,
      }) => {
        await openTicketPage(page, width, await freshTicketCode());
        await applicantCards(page).first().click();
        const panel = selectedApplicantPanel(page);
        await expect(
          panel.locator('[data-testid="selected-monthly-fee"]'),
        ).toContainText("月額 80,000円");
        await expect(
          panel.locator('[data-testid="selected-half-fee"]'),
        ).toContainText("半額 40,000円");
      });

      test("the date and time heading sits below the sticky countdown bar after choosing an applicant", async ({
        page,
      }) => {
        await openTicketPage(page, width, await freshTicketCode());
        await applicantCards(page).first().click();
        await dateTimeSection(page).scrollIntoViewIfNeeded();
        const bar = await countdownBar(page).boundingBox();
        const section = await dateTimeSection(page).boundingBox();
        if (bar === null || section === null)
          throw new Error(
            "countdown bar and date-time section must be rendered",
          );
        expect(section.y).toBeGreaterThanOrEqual(bar.y + bar.height);
      });

      test("the gap between the more-days button and the first time button is at least 8 pixels", async ({
        page,
      }) => {
        await openTicketPage(page, width, await freshTicketCode());
        await applicantCards(page).first().click();
        const firstSlot = page.locator('[data-testid="slot-button"]').first();
        await expect(firstSlot).toBeVisible();
        const slotBox = await firstSlot.boundingBox();
        const moreDays = page.locator("#more-days");
        const aboveBox = (await moreDays.isVisible())
          ? await moreDays.boundingBox()
          : await dayChips(page).last().boundingBox();
        if (slotBox === null || aboveBox === null)
          throw new Error(
            "the time buttons and the day controls must be rendered",
          );
        expect(
          slotBox.y - (aboveBox.y + aboveBox.height),
        ).toBeGreaterThanOrEqual(minimumGapPixels);
      });
    });
  }
});

test("the applicant grid shows five cards per row at 1280px", async ({
  page,
}) => {
  await openTicketPage(page, desktopWidthPixels, await freshTicketCode());
  await expect(applicantCards(page)).toHaveCount(applicantCount);
  const tops = await applicantCards(page).evaluateAll((elements) =>
    elements.map((element) => element.getBoundingClientRect().top),
  );
  const firstRowTop = tops[0];
  expect(tops.filter((top) => Math.abs(top - firstRowTop) < 1)).toHaveLength(
    fiveCardsPerRow,
  );
});

test("the countdown bar stays at the top of the viewport after scrolling down", async ({
  page,
}) => {
  await openTicketPage(page, narrowWidthPixels, await freshTicketCode());
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(countdownBar(page)).toBeVisible();
  const bar = await countdownBar(page).boundingBox();
  expect(Math.abs(bar?.y ?? Number.POSITIVE_INFINITY)).toBeLessThanOrEqual(1);
});

test("the first guidance sentence mentions the case-study consent", async ({
  page,
}) => {
  await openTicketPage(page, desktopWidthPixels, await freshTicketCode());
  await expect(
    page.locator('[data-testid="guidance-sentence"]').first(),
  ).toContainText("事例としてのご紹介への同意");
});

test("an invalid ticket explains what happened and shows the 30-minute booking link", async ({
  page,
}) => {
  await openInvalidTicketPage(page);
  await expect(
    page.getByRole("heading", { name: "この券では予約できません" }),
  ).toBeVisible();
  await expect(
    page.getByText("券のQRコードを、もう一度読み取ってください。"),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /30分/ })).toBeVisible();
});

for (const width of [narrowWidthPixels, desktopWidthPixels]) {
  test.describe(`selection layout at ${width}px`, () => {
    test.use({ hasTouch: width === narrowWidthPixels });

    test("the selected panel, the date heading and the first date sit below the countdown bar inside the viewport", async ({
      page,
    }) => {
      await openTicketPage(page, width, await freshTicketCode());
      const card = applicantCards(page).first();
      if (width === narrowWidthPixels) await card.tap();
      else await card.click();
      const panel = selectedApplicantPanel(page);
      await expect(panel).toBeVisible();
      const heading = page.locator("#slot-title");
      const firstDate = page.locator("#slot-days button").first();
      await expect(firstDate).toBeVisible();
      await expect(async () => {
        const barBox = await countdownBar(page).boundingBox();
        const viewport = page.viewportSize();
        if (barBox === null || viewport === null)
          throw new Error("countdown bar or viewport is missing");
        for (const target of [panel, heading, firstDate]) {
          const box = await target.boundingBox();
          if (box === null) throw new Error("element has no bounding box");
          expect(box.y).toBeGreaterThanOrEqual(barBox.y + barBox.height);
          expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
        }
      }).toPass();
    });
  });
}

test("after the half-price window has ended the selected panel shows only the regular fee", async ({
  page,
}) => {
  const agedTicketCode = await issueTicketCode({
    issuedAtEpochSeconds: Math.floor(Date.now() / 1000) - 700,
    serial: Math.floor(Math.random() * maxTicketSerial) + 1,
    signingKey: ticketSigningKey,
  });
  await openTicketPage(page, desktopWidthPixels, agedTicketCode);
  await applicantCards(page).first().click();
  await expect(
    selectedApplicantPanel(page).locator(
      '[data-testid="selected-monthly-fee"]',
    ),
  ).toContainText("月額 80,000円");
  await expect(
    selectedApplicantPanel(page).locator('[data-testid="selected-half-fee"]'),
  ).toBeHidden();
});

test("refreshes the calendar token after it expires during a booking", async ({
  page,
}) => {
  const email = `expired-token-${Date.now()}@example.com`;
  await openTicketPage(page, desktopWidthPixels, await freshTicketCode());
  await new Promise((resolve) => setTimeout(resolve, 6000));
  await selectApplicantAndSlot(page);
  await page.getByLabel("会社名").fill("株式会社トークン更新テスト");
  await page.getByLabel("氏名").fill("テスト 太郎");
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByRole("button", { name: "予約する" }).click();
  await expect(page.locator('[data-testid="booking-completion"]')).toContainText(email);
});

test("without a ticket code the page explains how to open it and links to the 30-minute booking page", async ({
  page,
}) => {
  await page.goto(pageBaseUrl + "/");
  await expect(
    page.getByRole("heading", { name: "AI社員との面接の予約" }),
  ).toBeVisible();
  await expect(
    page.getByText("会場でお渡しした券のQRコードから開いてください。"),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /30分/ })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "この券では予約できません" }),
  ).toBeHidden();
});
