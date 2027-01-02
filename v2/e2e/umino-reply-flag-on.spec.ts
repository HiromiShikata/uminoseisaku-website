import { expect, test } from "@playwright/test";

test.skip(
  process.env.E2E_UMINO_REPLY_FLAG_ON !== "1",
  "runs only against a build made with UMINO_REPLY_PUBLISHED=1 and filled settings",
);

const sectionHeadings = [
  "会話の例と届く通知の例",
  "できること",
  "答える相手の選び方",
  "始め方",
  "料金",
  "よくある質問",
  "UMINO Reply を始める",
];

for (const width of [375, 1440]) {
  test.describe(`umino-reply with the flag ON at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("renders the page in the agreed order and is indexable", async ({
      page,
    }) => {
      await page.goto("/umino-reply/");
      await expect(page.locator("h1")).toHaveText(
        "電話に出られないとき、AI が用件を聞いておきます",
      );
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
      const headings = await page.locator("main section h2").allTextContents();
      expect(headings).toEqual(sectionHeadings);
      await expect(page.locator("text=始め方").first()).toBeVisible();
      await expect(
        page.locator(
          "text=転送の設定方法と転送中の通話料は、ご契約中の電話会社の条件によります。",
        ),
      ).toBeVisible();
      await expect(
        page.locator('a[data-cta-id="umino-reply-apply"]'),
      ).toHaveAttribute("href", /.+/);
      await expect(page.locator(".legal-links a")).toHaveCount(3);
      await expect(page.locator(".product")).toContainText("UMINO Reply");
      await expect(page.locator(".product")).toContainText("AI 電話受付");
      await expect(page.locator("section.apply h2")).toHaveText(
        "UMINO Reply を始める",
      );
      await expect(page.locator(".faq-list")).toContainText(
        "発信番号と登録番号の一致だけで決めます。番号が非通知か未登録なら、限定した内容は AI に渡しません。",
      );
    });

    test("breaks the hero title only after the first clause", async ({
      page,
    }) => {
      await page.goto("/umino-reply/");
      const lines = await page.locator(".hero h1").evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return Array.from(range.getClientRects()).length;
      });
      expect(lines).toBeGreaterThanOrEqual(2);
      const box = await page.locator(".hero h1 .nowrap").boundingBox();
      expect(box?.width ?? 0).toBeLessThanOrEqual(width);
    });

    test("sends a cta_click GA4 event when the apply button is clicked", async ({
      page,
    }) => {
      await page.goto("/umino-reply/");
      await page.evaluate(() =>
        document.addEventListener("click", (event) => event.preventDefault(), {
          capture: true,
        }),
      );
      await page.locator('a[data-cta-id="umino-reply-apply"]').click();
      const ctaEvents = await page.evaluate(() => {
        const layer =
          (window as unknown as { dataLayer?: ArrayLike<unknown>[] })
            .dataLayer ?? [];
        return layer
          .map((entry) => Array.from(entry))
          .filter((entry) => entry[0] === "event" && entry[1] === "cta_click")
          .map((entry) => (entry[2] as { cta_id: string }).cta_id);
      });
      expect(ctaEvents).toContain("umino-reply-apply");
    });

    test("has no horizontal overflow", async ({ page }) => {
      await page.goto("/umino-reply/");
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  });
}
