import { describe, expect, it } from "vitest";
import { readAiAgentFailures2026Figures } from "./report-ai-agent-failures-2026-figures";

const expectedFigures = {
  causes: [
    ["誤った報告と誤検知", 647, 26.9],
    ["作業の停止と未完了", 373, 15.5],
    ["指示と規則の不備", 310, 12.9],
    ["接続先との不一致", 260, 10.8],
    ["人への不要な確認と報告の不備", 229, 9.5],
    ["許可のない操作と範囲外の操作", 122, 5.1],
    ["同時実行の衝突", 102, 4.2],
    ["利用枠と費用", 77, 3.2],
    ["計算機の資源の不足", 50, 2.1],
    ["社外への連絡の誤り", 50, 2.1],
    ["情報の取り扱い", 35, 1.5],
    ["その他", 148, 6.2],
  ],
  months: [
    ["1月", 3],
    ["2月", 2],
    ["3月", 34],
    ["4月", 13],
    ["5月", 130],
    ["6月", 183],
    ["7月", 109],
    ["8月", 278],
    ["9月", 444],
    ["10月", 465],
    ["11月", 208],
    ["12月", 534],
  ],
  total: 2403,
  lastQuarterTotal: 1207,
  dailyAverage: 6.6,
  lastQuarterCauseTotal: 207,
  lastQuarterDailyAverage: 13.1,
} as const;

describe("AI agent failures 2026 report figures", () => {
  const figures = readAiAgentFailures2026Figures();
  const figuresWithLastQuarterTotal = figures as typeof figures & {
    lastQuarterTotal: number;
  };

  it.each([
    ["causes", figures.causes, expectedFigures.causes],
    ["months", figures.months, expectedFigures.months],
  ] as const)(
    "publishes the corrected %s figures",
    (_type, items, expectedItems) => {
      expect(
        items.map((item) =>
          "name" in item
            ? [item.name, item.count, item.percentage]
            : [item.month, item.count],
        ),
      ).toEqual(expectedItems);
    },
  );

  it("publishes the required totals and aggregate values", () => {
    const causeTotal = figures.causes.reduce(
      (sum, figure) => sum + figure.count,
      0,
    );
    const monthlyTotal = figures.months.reduce(
      (sum, figure) => sum + figure.count,
      0,
    );
    const lastQuarterTotal = figures.months
      .slice(-3)
      .reduce((sum, figure) => sum + figure.count, 0);

    expect(causeTotal).toBe(expectedFigures.total);
    expect(monthlyTotal).toBe(expectedFigures.total);
    expect(lastQuarterTotal).toBe(expectedFigures.lastQuarterTotal);
    expect(figuresWithLastQuarterTotal.lastQuarterTotal).toBe(
      expectedFigures.lastQuarterTotal,
    );
    expect(figures.dailyAverage).toBe(expectedFigures.dailyAverage);
    expect(figures.lastQuarterCauseTotal).toBe(
      expectedFigures.lastQuarterCauseTotal,
    );
    expect(Math.round((causeTotal / 365) * 10) / 10).toBe(
      expectedFigures.dailyAverage,
    );
    expect(Math.round((lastQuarterTotal / 92) * 10) / 10).toBe(
      expectedFigures.lastQuarterDailyAverage,
    );
  });
});
