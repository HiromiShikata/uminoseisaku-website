import { describe, expect, it } from "vitest";
import { portfolioItems } from "./portfolio-items";

describe("portfolio items", () => {
  it.each([
    [
      "上場企業子会社のSaaS開発",
      "TypeScript, Next.js, NestJS, Prisma, PostgreSQL, Google Cloud, Terraform",
      "週3日の稼働で、2つのプロダクトの機能開発、インフラ、品質保証を並行して担当しています。2026年8月からの118日間で、約1,650件のプルリクエストをマージしました。返信漏れを防ぐ自動通知、本番と分離した検証環境、監査ログと設定変更の通知を整備しました。",
    ],
    [
      "医療分野の専門家マッチングサービス開発",
      "Python, Django, React, TypeScript, PostgreSQL, AWS, Terraform",
      "帳票PDFの生成時間を約10分の1に短縮しました。見積書や発注書の作成から、稼働報告の依頼、請求書の発行までを一連の流れとして開発しました。約7か月半で、約890件のプルリクエストをマージしました。",
    ],
    [
      "エンターテインメント業界向け会員制サイト構築",
      "TypeScript, Next.js, Cloudflare Workers, D1, R2, Stream, Terraform",
      "エンジニア2名がAIエージェントとともに、約2か月で本番公開しました。秒間300リクエストでもエラーは0件で、サーバー基盤の費用は月額5ドルです。認証基盤を自前で構築し、秘密鍵を毎日自動でローテーションしています。",
    ],
  ])(
    "places the new card %s first with its tech stack and description",
    (title, techStack, description) => {
      const index = portfolioItems.findIndex((item) => item.title === title);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(portfolioItems[index]).toEqual({ title, techStack, description });
    },
  );

  it("starts the list with the three new cards in order and keeps the existing eight after them", () => {
    expect(portfolioItems.slice(0, 3).map((item) => item.title)).toEqual([
      "上場企業子会社のSaaS開発",
      "医療分野の専門家マッチングサービス開発",
      "エンターテインメント業界向け会員制サイト構築",
    ]);
    expect(portfolioItems).toHaveLength(11);
    expect(portfolioItems[3]?.title).toBe("AI営業支援SaaS構築");
  });

  it("gives every card a non-empty title, tech stack and description", () => {
    for (const item of portfolioItems) {
      expect(item.title.trim()).not.toBe("");
      expect(item.techStack.trim()).not.toBe("");
      expect(item.description.trim()).not.toBe("");
    }
  });
});
