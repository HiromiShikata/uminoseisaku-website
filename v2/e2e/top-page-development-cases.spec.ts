import { expect, test } from "@playwright/test";

const viewports = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];

const salesSupportOutcome =
  "AIエージェントの導入後、1日に取り込む変更が平均約3件から約13件へ増え、開発の速さが約4倍に向上。";

const logisticsOutcome =
  "1日に作るプルリクエストが平均1.5件から最大50件へ増え、開発の速さが約33倍に向上。営業担当者から「改善が追いきれないほど早い」との評価。";

const membershipSiteOutcomeStart = "2026年4月30日の着手から7月2日に本番公開。";

const matchingServiceChallenge =
  "PDF生成に20秒以上かかり、同時生成ではタイムアウト。";

const caseCardBoxes = async (
  page: import("@playwright/test").Page,
): Promise<{ left: number; right: number }[]> =>
  page.locator("#cases .case").evaluateAll((cards) =>
    cards.map((card) => {
      const box = card.getBoundingClientRect();
      return { left: box.left, right: box.right };
    }),
  );

test.describe("top page development cases section", () => {
  for (const viewport of viewports) {
    test.describe(`at ${viewport.width}px (${viewport.name})`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });
        await page.goto("/");
      });

      test("shows the cases section with 7 visible cards", async ({ page }) => {
        await expect(page.locator("#cases")).toBeVisible();
        const cards = page.locator("#cases .case");
        await expect(cards).toHaveCount(7);
        for (let index = 0; index < 7; index += 1) {
          await expect(cards.nth(index)).toBeVisible();
        }
      });

      test("does not overflow horizontally", async ({ page }) => {
        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

        const boxes = await caseCardBoxes(page);
        expect(boxes).toHaveLength(7);
        for (const box of boxes) {
          expect(box.left).toBeGreaterThanOrEqual(0);
          expect(box.right).toBeLessThanOrEqual(viewport.width);
        }
      });

      test("does not show the three withheld cases", async ({ page }) => {
        const cards = page.locator("#cases .case");
        for (const withheld of [
          "AIスタートアップ企業",
          "AI組み込み環境",
          "AIエージェント導入の技術顧問",
        ]) {
          await expect(
            cards.filter({
              has: page.getByRole("heading", { name: withheld, exact: true }),
            }),
          ).toHaveCount(0);
        }
      });

      test("shows the 営業支援AIプロダクト outcome text", async ({ page }) => {
        await expect(
          page
            .locator("#cases")
            .getByText(salesSupportOutcome, { exact: true }),
        ).toBeVisible();
      });

      test("shows the ロジスティクスSaaS outcome text", async ({ page }) => {
        await expect(
          page.locator("#cases").getByText(logisticsOutcome, { exact: true }),
        ).toBeVisible();
      });

      test("shows the 会員制ウェブサイト outcome with its publication date", async ({
        page,
      }) => {
        await expect(
          page
            .locator("#cases")
            .getByText(membershipSiteOutcomeStart, { exact: false }),
        ).toBeVisible();
      });

      test("shows the 専門家マッチングサービス challenge row and its tags", async ({
        page,
      }) => {
        const card = page.locator("#cases .case").filter({
          has: page.getByRole("heading", {
            name: "専門家マッチングサービス",
          }),
        });
        await expect(
          card.getByText(matchingServiceChallenge, { exact: true }),
        ).toBeVisible();
        await expect(card.locator(".tags span")).toHaveText([
          "TypeScript",
          "React",
          "Python",
          "Django",
          "AWS",
          "Terraform",
          "Docker",
          "PostgreSQL",
        ]);
        await expect(card.locator("dt", { hasText: "業種" })).toHaveCount(0);
      });
    });
  }
});
