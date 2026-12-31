import { expect, test } from "@playwright/test";
import {
  desktopWidthPixels,
  freshTicketCode,
  narrowWidthPixels,
  openTicketPage,
  selectedApplicantPanel,
  countdownBar,
  applicantCards,
} from "./booking-helpers.ts";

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
