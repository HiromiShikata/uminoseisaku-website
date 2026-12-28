import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

const policyPath = resolve(process.cwd(), '../docs/md/privacypolicy.md');
const approvedArticleEight = `## 第8条（Cookie およびアクセス解析）

当社は、利用状況の把握と改善のため、次のアクセス解析ツールを利用しています。

1. Google アナリティクス（Google LLC）: Cookie を用いて、閲覧したページ、リンクやボタンのクリック、ページを読み進めた位置、ページの表示速度などの閲覧の履歴等の情報を収集します。
1. Microsoft Clarity（Microsoft Corporation）: Cookie 等を用いて、ページ上のクリックやスクロールの位置と画面の操作の記録を収集します。入力欄に入力された内容は収集しません。
1. Google Search Console（Google LLC）: 当社のウェブサイトが Google の検索結果に表示された回数、クリックされた回数、検索に使われた語句を集計した情報を、Google から受け取ります。

収集された情報は各提供元が管理し、米国その他の外国のサーバーに保管される可能性があります。

Cookie の利用を拒否する場合は、ブラウザの設定を変更してください。Google アナリティクスによる情報の収集を無効にする場合は、Google が提供するオプトアウト アドオン（https://tools.google.com/dlpage/gaoptout）をご利用ください。`;
const approvedCookiesEnding = 'We use the following analytics tools to understand and improve how our Site is used: Google Analytics (Google LLC), which uses cookies to collect the pages viewed, clicks on links and buttons, how far a page is read, and page loading performance; Microsoft Clarity (Microsoft Corporation), which uses cookies and similar technologies to collect click and scroll positions and recordings of on-page interactions, excluding text typed into input fields; and Google Search Console (Google LLC), from which we receive aggregated data on how often our Site appears and is clicked in Google Search and the search terms used. This information is managed by each provider and may be stored on servers in the United States or other countries. To opt out of Google Analytics, use the Google Analytics Opt-out Browser Add-on (https://tools.google.com/dlpage/gaoptout).';

function tableCells(line: string) {
  return line.split('|').slice(1, -1).map((cell) => cell.trim());
}

describe('privacy policy approved edits', () => {
  test('contains the approved campaign purpose and handling statements', async () => {
    const policy = await readFile(policyPath, 'utf8');
    expect(policy).toContain('キャンペーンへのご応募の受付、お譲りする方への品の発送、発送に関するご連絡');
    expect(policy).toContain('氏名、会社名、部署・役職、電子メールアドレス、電話番号、郵便番号、お届け先の住所');
    expect(policy).toContain('キャンペーンへのご応募でお預かりした個人情報は、適切に管理し、ご応募の受付、お譲りする品の発送ならびに当社のプロモーション、キャンペーン、イベント等のご案内の目的以外には使用いたしません。');
    expect(policy).toContain('お譲りする品の配送');
    expect(policy).toContain('個人情報の取得、利用、保管、消去の各段階における取扱方法を定め、これに従って個人情報を取り扱います。');
    expect(policy).toContain('個人情報を取り扱うサービスへのアクセス権限を必要な者に限定し、アクセス制御と認証により不正アクセスを防止します。');
  });

  test('does not contain the deleted inquiry-form text', async () => {
    const policy = await readFile(policyPath, 'utf8');
    expect(policy).not.toContain('お問い合わせフォームについても');
  });

  test('places the phone row immediately after the email row', async () => {
    const lines = (await readFile(policyPath, 'utf8')).split('\n');
    const emailRowIndex = lines.findIndex((line) => tableCells(line)[0] === '電子メール');
    expect(emailRowIndex).toBeGreaterThanOrEqual(0);
    expect(tableCells(lines[emailRowIndex + 1])).toEqual(['電話', '050-5354-8192']);
  });

  test('does not retain the removed giveaway wording in 第4条', async () => {
    const policy = await readFile(policyPath, 'utf8');
    const articleFour = policy.slice(policy.indexOf('## 第４条'), policy.indexOf('## 第５条'));
    const campaignParagraphStart = articleFour.indexOf('キャンペーンへのご応募でお預かりした');
    const campaignParagraph = articleFour.slice(campaignParagraphStart, articleFour.indexOf('\n\n', campaignParagraphStart));
    expect(articleFour).not.toMatch(/第４条[\s\S]*当選者|第４条[\s\S]*景品/);
    expect(campaignParagraph).not.toContain('当選者');
    expect(campaignParagraph).not.toContain('景品');
  });

  test('matches the approved 第8条 text', async () => {
    const policy = await readFile(policyPath, 'utf8');
    const articleEight = policy.slice(policy.indexOf('## 第8条'), policy.indexOf('## 第9条')).trim();
    expect(articleEight).toBe(approvedArticleEight.trim());
  });

  test('contains the approved Japanese policy dates', async () => {
    const policy = await readFile(policyPath, 'utf8');
    expect(policy).toContain('改定日: 2026年12月29日');
    expect(policy).toContain('施行日: 2026年12月29日');
  });

  test('contains the approved English policy dates', async () => {
    const policy = await readFile(resolve(process.cwd(), '../docs/md/privacypolicy-en.md'), 'utf8');
    expect(policy).toContain('Last updated: Dec. 29, 2026');
    expect(policy).toContain('This Privacy Policy is effective as of Dec. 29, 2026');
  });

  test('matches the approved Cookies wording', async () => {
    const policy = await readFile(resolve(process.cwd(), '../docs/md/privacypolicy-en.md'), 'utf8');
    const cookies = policy.slice(policy.indexOf('## Cookies'), policy.indexOf('## Security')).trim();
    expect(cookies.endsWith(approvedCookiesEnding)).toBe(true);
  });

  test('does not contain PostHog', async () => {
    const japanesePolicy = await readFile(policyPath, 'utf8');
    const englishPolicy = await readFile(resolve(process.cwd(), '../docs/md/privacypolicy-en.md'), 'utf8');
    expect(japanesePolicy).not.toContain('PostHog');
    expect(englishPolicy).not.toContain('PostHog');
  });
});
