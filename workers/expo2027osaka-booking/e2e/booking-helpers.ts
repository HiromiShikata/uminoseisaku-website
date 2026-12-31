import { expect, test, type Locator, type Page } from "@playwright/test";
import { issueTicketCode, maxTicketSerial } from "../src/domain/ticket-code.ts";

export { issueTicketCode, maxTicketSerial };

export const requireEnv = (name: string): string => {
  const value = process.env[name];
  if (value === undefined || value.length === 0) {
    throw new Error(
      `${name} is required: set it to the running environment's base URL or test value before running this spec`,
    );
  }
  return value;
};

export const pageBaseUrl = requireEnv("PAGE_BASE_URL");
export const bookingApiBaseUrl = requireEnv("BOOKING_API_BASE_URL");
export const ticketSigningKey = requireEnv("TICKET_SIGNING_KEY");

export const freshTicketCode = async (): Promise<string> =>
  issueTicketCode({
    issuedAtEpochSeconds: Math.floor(Date.now() / 1000),
    serial: Math.floor(Math.random() * maxTicketSerial) + 1,
    signingKey: ticketSigningKey,
  });

export const invalidTicketCode = "INVALIDTICKET000000";
export const desktopWidthPixels = 1280;
export const narrowWidthPixels = 400;
export const viewportHeightPixels = 900;
export const fiveCardsPerRow = 5;
export const applicantCount = 10;
export const benefitCompanyLimit = 10;
export const consentCheckboxName = /事例としてのご紹介への同意/;
export const consentPriceLines = [
  "最初の3か月 月額 40,000円（税抜）",
  "その後 月額 80,000円（税抜）",
];
export const regularPriceLines = ["月額 80,000円（税抜）"];
export const bookingEmail = `invitee-${Date.now()}@example.com`;

export const ticketPageUrl = (ticketCode: string): string =>
  `${pageBaseUrl}/?ticket=${ticketCode}`;

export const applicantCards = (page: Page): Locator =>
  page.locator('[data-testid="applicant-card"]');
export const priceLines = (page: Page): Locator =>
  page.locator('[data-testid="price-line"]');
export const selectedApplicantPanel = (page: Page): Locator =>
  page.locator('[data-testid="selected-applicant-panel"]');
export const dateTimeSection = (page: Page): Locator =>
  page.locator('[data-testid="date-time-section"]');
export const countdownBar = (page: Page): Locator =>
  page.locator('[data-testid="countdown-bar"]');
export const dayChips = (page: Page): Locator =>
  page.locator('[data-testid="day-chip"]');
export const minimumGapPixels = 8;

export const openTicketPage = async (
  page: Page,
  width: number,
  ticketCode: string,
): Promise<void> => {
  await page.setViewportSize({ width, height: viewportHeightPixels });
  await page.goto(ticketPageUrl(ticketCode));
  await expect(countdownBar(page)).toBeVisible();
};

export const openInvalidTicketPage = async (page: Page): Promise<void> => {
  await page.setViewportSize({
    width: desktopWidthPixels,
    height: viewportHeightPixels,
  });
  await page.goto(ticketPageUrl(invalidTicketCode));
};

export const boxOf = async (
  locator: Locator,
): Promise<{ y: number; height: number }> =>
  locator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { y: rect.top + window.scrollY, height: rect.height };
  });

export const selectApplicantAndSlot = async (page: Page): Promise<void> => {
  await applicantCards(page).first().click();
  await page.locator('[data-testid="slot-button"]').first().click();
};
