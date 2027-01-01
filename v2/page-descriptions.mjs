// Descriptions written per served page, used for search and social previews.
// A page whose BaseLayout description is empty takes its text from here; a page
// that has none makes the build fail (see astro.config.mjs).
export const PAGE_DESCRIPTIONS = {
  "/": "ソフトウェアの設計・開発・運用、セキュリティ改善、AIエージェントの導入を支援します。",
  "/about.html": "海野制作株式会社の会社概要です。",
  "/expo2026/giveaway/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/B07CBP9FFT/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/B0825Y61Y7/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/B08V4W9P6K/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/B09KR9ZJZT/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/B09PMLJ8VN/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/B09PMN664N/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/B0B8G8TJXL/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/B0BR6PVKJV/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/B0CY8D7LS5/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/B0DF78DF6Q/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/B0DNJ9Z9QT/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/B0FK39WCG8/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/B0FNMMLH4J/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/B0G525PDPX/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/B0G526QWFG/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/B0G69ZRMJW/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/B0GX12JQVQ/": "ご応募の受付は終了いたしました。",
  "/expo2026/giveaway/thanks.html": "ご応募いただき、誠にありがとうございます。ご応募を承りました。",
  "/expo2026/letter/": "AIエージェント博2026のブースにお越しいただいた方へ、IT何でも相談サポートをご案内します。",
  "/guide/ai/guide-7k2f9.html": "中小企業が生成AIを業務に組み込む手順と費用の目安を整理します。",
  "/guide/ai/thanks.html": "資料のお申し込みをありがとうございます。ダウンロードの準備が整うまで少々お待ちください。",
  "/lp-preview/assets/umino-ai-agent-development-field-record.html": "AIエージェントを組み込んだ受託開発の実測記録をご案内します。",
  "/lp-preview/generative-ai/": "生成AIを組み込んだシステムの受託開発をご案内します。",
  "/lp-preview/system-development/": "業務システムの受託開発を、要件の整理からリリースまでご案内します。",
  "/lp-preview/system-renewal/": "既存システムの作り直し・移行の受託開発をご案内します。",
  "/lp-preview/thanks/consultation/": "ご相談のお申し込みを受け付けました。",
  "/lp-preview/thanks/download/": "資料のお申し込みを受け付けました。資料の内容について、1時間の無料相談も受け付けています。",
  "/ma/": "ご案内のページは、お送りしたご案内に記載のURLからご覧ください。",
  "/privacypolicy-corporate-advisory.html": "海野制作株式会社 コーポレートアドバイザリー事業部のプライバシーポリシーです。",
  "/privacypolicy-en.html": "Privacy Policy of UMINO Seisaku Inc.",
  "/privacypolicy.html": "海野制作株式会社のプライバシーポリシーです。",
  "/support.html": "プロジェクトのご支援に関するご案内です。",
  "/termsofservice.html": "海野制作株式会社の利用規約です。",
};

export function pageDescriptionFor(servedPath) {
  const description = Object.hasOwn(PAGE_DESCRIPTIONS, servedPath)
    ? PAGE_DESCRIPTIONS[servedPath]
    : undefined;
  if (!description) {
    throw new Error(`no description is written for ${servedPath}`);
  }
  return description;
}
