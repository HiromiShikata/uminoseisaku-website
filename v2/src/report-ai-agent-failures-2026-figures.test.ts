import { describe, expect, it } from "vitest";
import { readAiAgentFailures2026Figures } from "./report-ai-agent-failures-2026-figures";

const totalCorrections = 2105;

const expectedCauses = [
  ["誤った報告と誤検知", 601, 28.6],
  ["作業の停止と未完了", 333, 15.8],
  ["指示と規則の不備", 265, 12.6],
  ["接続先との不一致", 210, 10.0],
  ["人への不要な確認と報告の不備", 171, 8.1],
  ["許可のない操作と範囲外の操作", 102, 4.8],
  ["同時実行の衝突", 93, 4.4],
  ["利用枠と費用", 65, 3.1],
  ["計算機の資源の不足", 45, 2.1],
  ["社外への連絡の誤り", 45, 2.1],
  ["情報の取り扱い", 27, 1.3],
  ["その他", 148, 7.0],
] as const;

const expectedMonthlyCounts = [
  ["1月", 0],
  ["2月", 2],
  ["3月", 25],
  ["4月", 4],
  ["5月", 65],
  ["6月", 134],
  ["7月", 105],
  ["8月", 253],
  ["9月", 437],
  ["10月", 449],
  ["11月", 176],
  ["12月", 455],
] as const;

describe("AI agent failures 2026 report figures", () => {
  it("publishes every cause count and its stated percentage", () => {
    const figures = readAiAgentFailures2026Figures();

    expect(figures.causes).toHaveLength(expectedCauses.length);
    for (const [causeName, expectedCount, expectedPercentage] of expectedCauses) {
      const cause = figures.causes.find((item) => item.name === causeName);

      expect(cause).toEqual({
        name: causeName,
        count: expectedCount,
        percentage: expectedPercentage,
      });
      expect(cause?.percentage).toBe(
        Math.round((expectedCount / totalCorrections) * 1000) / 10,
      );
    }
    expect(figures.causes.every((cause) => cause.percentage !== undefined)).toBe(
      true,
    );
    expect(figures.causes.reduce((sum, cause) => sum + cause.count, 0)).toBe(
      totalCorrections,
    );
  });

  it.each(expectedMonthlyCounts)(
    "publishes the %s monthly correction count",
    (month, expectedCount) => {
      const figures = readAiAgentFailures2026Figures();
      const monthFigure = figures.months.find((item) => item.month === month);

      expect(monthFigure).toEqual({ month, count: expectedCount });
    },
  );

  it("publishes the quarterly and daily aggregates from the report", () => {
    const figures = readAiAgentFailures2026Figures();
    const causeTotal = figures.causes.reduce((sum, { count }) => sum + count, 0);
    const monthlyTotal = figures.months.reduce(
      (sum, { count }) => sum + count,
      0,
    );
    const lastQuarterCount = figures.months
      .filter(({ month }) => ["10月", "11月", "12月"].includes(month))
      .reduce((sum, { count }) => sum + count, 0);

    expect(monthlyTotal).toBe(totalCorrections);
    expect(lastQuarterCount).toBe(1080);
    expect(Math.round((lastQuarterCount / 92) * 10) / 10).toBe(11.7);
    expect(Math.round((causeTotal / 365) * 10) / 10).toBe(5.8);
  });
});
