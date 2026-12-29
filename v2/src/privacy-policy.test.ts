import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";

const policyPath = resolve(process.cwd(), "../docs/md/privacypolicy.md");

function tableCells(line: string) {
  return line
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim());
}

describe("privacy policy approved edits", () => {
  test("contains the approved campaign purpose and handling statements", async () => {
    const policy = await readFile(policyPath, "utf8");
    expect(policy).toContain(
      "キャンペーンへのご応募の受付、お譲りする方への品の発送、発送に関するご連絡",
    );
    expect(policy).toContain(
      "氏名、会社名、部署・役職、電子メールアドレス、電話番号、郵便番号、お届け先の住所",
    );
    expect(policy).toContain(
      "キャンペーンへのご応募でお預かりした個人情報は、適切に管理し、ご応募の受付、お譲りする品の発送ならびに当社のプロモーション、キャンペーン、イベント等のご案内の目的以外には使用いたしません。",
    );
    expect(policy).toContain("お譲りする品の配送");
    expect(policy).toContain(
      "個人情報の取得、利用、保管、消去の各段階における取扱方法を定め、これに従って個人情報を取り扱います。",
    );
    expect(policy).toContain(
      "個人情報を取り扱うサービスへのアクセス権限を必要な者に限定し、アクセス制御と認証により不正アクセスを防止します。",
    );
  });

  test("does not contain the deleted inquiry-form text", async () => {
    const policy = await readFile(policyPath, "utf8");
    expect(policy).not.toContain("お問い合わせフォームについても");
  });

  test("places the phone row immediately after the email row", async () => {
    const lines = (await readFile(policyPath, "utf8")).split("\n");
    const emailRowIndex = lines.findIndex(
      (line) => tableCells(line)[0] === "電子メール",
    );
    expect(emailRowIndex).toBeGreaterThanOrEqual(0);
    expect(tableCells(lines[emailRowIndex + 1])).toEqual([
      "電話",
      "050-5354-8192",
    ]);
  });

  test("does not retain the removed giveaway wording in 第4条", async () => {
    const policy = await readFile(policyPath, "utf8");
    const articleFour = policy.slice(
      policy.indexOf("## 第４条"),
      policy.indexOf("## 第５条"),
    );
    const campaignParagraphStart =
      articleFour.indexOf("キャンペーンへのご応募でお預かりした");
    const campaignParagraph = articleFour.slice(
      campaignParagraphStart,
      articleFour.indexOf("\n\n", campaignParagraphStart),
    );
    expect(articleFour).not.toMatch(/第４条[\s\S]*当選者|第４条[\s\S]*景品/);
    expect(campaignParagraph).not.toContain("当選者");
    expect(campaignParagraph).not.toContain("景品");
  });
});
