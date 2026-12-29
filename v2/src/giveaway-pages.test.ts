import { readFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { describe, expect, test } from "vitest";
import { loadItems } from "../../docs/expo2026/giveaway/build-pages.mjs";

const giveawayDir = resolve(process.cwd(), "../_site/expo2026/giveaway");
const privacyHref = "https://uminoseisaku.com/privacypolicy.html";
const lead =
  "AI社員やらかし博2026のご来場特典として、展示会のブースで使用した備品をお譲りいたします。ほかの品へのご応募は、一覧ページからお選びください。";
const formIntro =
  "品は、展示会の終了後に会場から直接お送りいたします。お届け先をご入力のうえ、「この品に応募する」を押してください。ご応募は、お一人様1品につき1回に限ります。";
const personalNotice =
  "お預かりした個人情報は適切に管理し、お譲りする品の発送ならびに当社のプロモーション、キャンペーン、イベントなどのご案内の目的以外には使用いたしません。";
const addressNotice =
  "今回ご入力いただいたご住所は、今後のキャンペーンに利用いたします。";
const consentLabel =
  "海野制作株式会社の「プライバシーポリシー」に同意のうえ、応募いたします";
const terms = [
  "1. お一人様1品につき、1回のご応募に限ります。",
  "2. ご応募の締切は、2026年12月16日 16時00分までといたします。締切後のご応募はお受けできません。",
  "3. ご応募数がお譲りする数を上回る場合は、2026年12月16日に抽選でお譲りする方を決定いたします。",
  "4. お譲りする方へのお知らせは、品の発送をもって代えさせていただきます。ご応募時のメールアドレス宛には、ご連絡いたしません。",
  "5. 送料は着払いにてご負担をお願いいたします。",
  "6. 品は、展示会の終了後に会場から直接お送りいたします。",
  "7. お譲りする品は展示会で使用したものです。現状のままお送りいたします。",
  "8. お渡し後の返品および交換は、お受けいたしかねます。",
  "9. お届け先の不備などによりお届けできない場合は、お譲りを取り消させていただくことがあります。",
  "10. 本企画の内容は、当社の判断により変更または中止する場合があります。",
  "11. ご来場、ご購入、ご商談は、ご応募の条件ではありません。",
];

describe("generated giveaway pages", () => {
  async function generatedPages() {
    const items = loadItems(
      await readFile(join(giveawayDir, "items.json"), "utf8"),
    );
    const entries = await readdir(giveawayDir, { withFileTypes: true });
    const pages = await Promise.all(
      items.map(
        async (item) =>
          [
            item,
            await readFile(join(giveawayDir, item.asin, "index.html"), "utf8"),
          ] as const,
      ),
    );
    return { items, entries, pages };
  }
  test("has exactly one generated directory per item and links from list", async () => {
    const { items, entries } = await generatedPages();
    expect(
      entries
        .filter(
          (entry) => entry.isDirectory() && /^[A-Z0-9]{10}$/.test(entry.name),
        )
        .map((entry) => entry.name)
        .sort(),
    ).toEqual(items.map((item) => item.asin).sort());
    const list = await readFile(join(giveawayDir, "index.html"), "utf8");
    for (const item of items) expect(list).toContain(`href="./${item.asin}/"`);
  });
  test("keeps the page-level hero band on every giveaway page", async () => {
    const { items, pages } = await generatedPages();
    const paths = [...items.map((item) => item.asin), "index"];
    for (const [path, html] of [
      ...pages.map(([item, html]) => [item.asin, html] as const),
      [
        "index",
        await readFile(join(giveawayDir, "index.html"), "utf8"),
      ] as const,
      [
        "thanks",
        await readFile(join(giveawayDir, "thanks.html"), "utf8"),
      ] as const,
    ]) {
      expect(html.match(/<header class="hero">/g)?.length, path).toBe(1);
    }
    expect(paths).toHaveLength(18);
  });
  test("contains exact required copy and item-specific values", async () => {
    const { pages } = await generatedPages();
    for (const [item, html] of pages) {
      expect(html).toContain(`ブース備品の${item.name}をお譲りします`);
      expect(html).toContain(lead);
      expect(html).toContain("商品情報");
      expect(html).toContain("ご応募フォーム");
      expect(html).toContain(formIntro);
      for (const text of [
        "例：海野 太郎",
        "例：海野制作株式会社",
        "例：情報システム部 部長",
        "お届けに関するご連絡に使用いたします。",
        "ハイフンなしの7桁　例：1070062",
        "都道府県から建物名・部屋番号まで",
        personalNotice,
        addressNotice,
        consentLabel,
        "この品に応募する",
        "応募規約",
        ...terms,
      ])
        expect(html).toContain(text);
      expect(html).toContain(`href="${privacyHref}"`);
      expect(html).toMatch(
        /href="https:\/\/uminoseisaku\.com\/privacypolicy\.html"[^>]*target="_blank"[^>]*rel="[^"]*noopener/,
      );
      expect(html).toContain(
        item.quantity === 1 ? "1点" : `${item.quantity}名様に1${item.unit}ずつ`,
      );
    }
    const counter =
      pages.find(([item]) => item.asin === "B0BR6PVKJV")?.[1] ?? "";
    expect(counter).toContain(
      "<title>ブース備品のカウンターテーブルセットをお譲りします</title>",
    );
    expect(counter).toContain("4名様に1セットずつ");
  });
  test("places notices immediately before the consent checkbox in document order", async () => {
    const { pages } = await generatedPages();
    for (const [, html] of pages) {
      const consentIndex = html.indexOf(consentLabel);
      expect(html.lastIndexOf(personalNotice, consentIndex)).toBeGreaterThan(
        -1,
      );
      expect(html.lastIndexOf(addressNotice, consentIndex)).toBeGreaterThan(-1);
      expect(html.lastIndexOf(personalNotice, consentIndex)).toBeLessThan(
        consentIndex,
      );
      expect(html.lastIndexOf(addressNotice, consentIndex)).toBeLessThan(
        consentIndex,
      );
    }
  });
  test("does not contain banned giveaway wording", async () => {
    const { items } = await generatedPages();
    const paths = [
      ...items.map((item) => join(giveawayDir, item.asin, "index.html")),
      join(giveawayDir, "index.html"),
      join(giveawayDir, "thanks.html"),
    ];
    for (const path of paths)
      expect(await readFile(path, "utf8")).not.toMatch(
        /当たる|当選|抽選プレゼント/,
      );
  });
  test("does not contain forbidden entry ids in generated pages", async () => {
    const { items } = await generatedPages();
    const paths = [
      ...items.map((item) => join(giveawayDir, item.asin, "index.html")),
      join(giveawayDir, "index.html"),
      join(giveawayDir, "thanks.html"),
    ];
    for (const path of paths) {
      const html = await readFile(path, "utf8");
      for (const entryId of [
        "entry.167272027",
        "entry.987887187",
        "entry.1280143788",
      ])
        expect(html).not.toContain(entryId);
    }
  });
  test("contains the thanks copy", async () => {
    const thanks = await readFile(join(giveawayDir, "thanks.html"), "utf8");
    expect(thanks).toContain(
      "ご応募いただき、誠にありがとうございます。ご応募を承りました。",
    );
    expect(thanks).toContain(
      "お譲りする方は2026年12月16日に決定し、品の発送をもってお知らせいたします。",
    );
  });
});
