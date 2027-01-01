import { describe, expect, it } from "vitest";
import { readAiAgentFailures2026Figures } from "./report-ai-agent-failures-2026-figures";

const expectedCauseNames = [
  "誤った報告と誤検知", "作業の停止と未完了", "指示と規則の不備", "接続先との不一致",
  "人への不要な確認と報告の不備", "許可のない操作と範囲外の操作", "同時実行の衝突",
  "利用枠と費用", "計算機の資源の不足", "社外への連絡の誤り", "情報の取り扱い", "その他",
] as const;
const expectedMonthNames = [
  "1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月",
] as const;

describe("AI agent failures 2026 report figures", () => {
  const figures = readAiAgentFailures2026Figures();
  const figuresWithLastQuarterTotal = figures as typeof figures & { lastQuarterTotal: number };

  it.each([
    ["causes", figures.causes, 12, expectedCauseNames],
    ["months", figures.months, 12, expectedMonthNames],
  ] as const)("publishes the required %s count and names", (_type, items, length, names) => {
    expect(items).toHaveLength(length);
    expect(items.map((item) => ("name" in item ? item.name : item.month))).toEqual(names);
  });

  it("keeps totals and rounded aggregate values consistent", () => {
    const causeTotal = figures.causes.reduce((sum, figure) => sum + figure.count, 0);
    const monthlyTotal = figures.months.reduce((sum, figure) => sum + figure.count, 0);
    const lastQuarterTotal = figures.months
      .filter(({ month }) => ["10月", "11月", "12月"].includes(month))
      .reduce((sum, figure) => sum + figure.count, 0);

    expect(causeTotal).toBe(monthlyTotal);
    expect(lastQuarterTotal).toBe(figuresWithLastQuarterTotal.lastQuarterTotal);
    for (const figure of figures.causes) {
      expect(figure.percentage).toBe(Math.round((figure.count / causeTotal) * 1000) / 10);
    }
    const dailyAverage = Math.round((causeTotal / 365) * 10) / 10;
    const lastQuarterDailyAverage = Math.round((lastQuarterTotal / 92) * 10) / 10;
    expect(dailyAverage).toBe(Number(dailyAverage.toFixed(1)));
    expect(lastQuarterDailyAverage).toBe(Number(lastQuarterDailyAverage.toFixed(1)));
  });
});
