import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, test } from "vitest";
import {
  loadItems,
  renderItemPage,
  renderListPage,
  renderThanksPage,
  writeGiveawayPages,
} from "../../docs/expo2026/giveaway/build-pages.mjs";

const giveawayDir = resolve(process.cwd(), "../docs/expo2026/giveaway");
const itemJsonPath = join(giveawayDir, "items.json");

describe("giveaway page builder", () => {
  test("loads 17 unique items with existing images", async () => {
    const items = loadItems(await readFile(itemJsonPath, "utf8"));
    expect(items).toHaveLength(17);
    expect(new Set(items.map((item) => item.asin)).size).toBe(17);
    expect(items.every((item) => item.image === `img/${item.asin}.jpg`)).toBe(
      true,
    );
    expect(
      items.every((item) => existsSync(join(giveawayDir, item.image))),
    ).toBe(true);
  });
  test("renders escaped item data and required item copy", () => {
    const item = {
      asin: "TEST",
      name: 'A & "商品"',
      amazonUrl: "https://amazon.example/item",
      amazonTitle: "商品",
      price: 1234,
      quantity: 1,
      unit: "",
      image: "img/TEST.jpg",
    };
    const html = renderItemPage(item);
    expect(html).toContain(
      "ブース備品のA &amp; &quot;商品&quot;をお譲りします",
    );
    expect(html).toContain("税込 1,234円");
    expect(html).toContain('href="https://amazon.example/item"');
    expect(html).toContain("1点");
    expect(html).toContain("応募規約");
    expect(html).toContain(
      '<p class="terms-item">11. ご来場、ご購入、ご商談は、ご応募の条件ではありません。</p>',
    );
    expect(html).not.toContain("<small>11.");
    expect(html.indexOf("お預かりした個人情報は適切に管理し")).toBeLessThan(
      html.indexOf("同意のうえ、応募いたします"),
    );
    expect(html.indexOf("今回ご入力いただいたご住所は")).toBeLessThan(
      html.indexOf("同意のうえ、応募いたします"),
    );
  });
  test("cancels native submission for every rendered item page", async () => {
    const items = loadItems(await readFile(itemJsonPath, "utf8"));

    for (const item of items) {
      const parsed = new DOMParser().parseFromString(
        renderItemPage(item),
        "text/html",
      );
      const form = parsed.querySelector("#giveaway-form");

      expect(form?.getAttribute("onsubmit")).toBe("return false");
    }
  });
  test("renders comma-grouped prices on item and list pages", async () => {
    const items = loadItems(await readFile(itemJsonPath, "utf8"));
    const items14300 = items.filter((item) => item.price === 14300);
    const item10479 = items.find((item) => item.asin === "B0BR6PVKJV")!;
    expect(items14300).not.toHaveLength(0);
    for (const item of items14300) {
      const html = renderItemPage(item);
      expect(html).toContain("税込 14,300円");
      expect(html).not.toContain("税込 14300円");
    }
    const item10479Html = renderItemPage(item10479);
    expect(item10479Html).toContain("税込 10,479円");
    expect(item10479Html).not.toContain("税込 10479円");
    expect(renderListPage(items)).toContain(
      "<h2>カウンターテーブルセット</h2><p>税込 10,479円</p>",
    );
  });
  test("renders list and thanks pages", () => {
    const items = [
      {
        asin: "A",
        name: "品",
        amazonUrl: "https://example.com",
        amazonTitle: "商品",
        price: 1,
        quantity: 2,
        unit: "個",
        image: "img/A.jpg",
      },
    ];
    expect(renderListPage(items)).toContain("./A/");
    expect(renderThanksPage()).toContain(
      "ご応募いただき、誠にありがとうございます。ご応募を承りました。",
    );
  });
  test("writes every page into the requested directory", async () => {
    const outDir = await mkdtemp(join(tmpdir(), "giveaway-pages-"));
    try {
      const items = loadItems(await readFile(itemJsonPath, "utf8"));
      await writeGiveawayPages({ items, outDir });
      const entries = await readdir(outDir, { withFileTypes: true });
      expect(entries.filter((entry) => entry.isDirectory())).toHaveLength(17);
      expect(await readFile(join(outDir, "index.html"), "utf8")).toContain(
        "./",
      );
      expect(await readFile(join(outDir, "thanks.html"), "utf8")).toContain(
        "ご応募を承りました。",
      );
    } finally {
      await rm(outDir, { recursive: true, force: true });
    }
  });
});
