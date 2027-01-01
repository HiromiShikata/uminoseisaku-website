export type CauseFigure = {
  name: string;
  count: number;
  percentage: number;
};

export type MonthFigure = {
  month: string;
  count: number;
};

export type AiAgentFailures2026Figures = {
  causes: CauseFigure[];
  months: MonthFigure[];
  total: number;
  perMonthAverage: number;
  lastQuarterCauseTotal: number;
  lastQuarterTotal: number;
  lastQuarterDailyAverage: number;
};

export function readAiAgentFailures2026Figures(): AiAgentFailures2026Figures {
  return {
    causes: [
      { name: "誤った報告と誤検知", count: 647, percentage: 26.9 },
      { name: "作業の停止と未完了", count: 373, percentage: 15.5 },
      { name: "指示と規則の不備", count: 310, percentage: 12.9 },
      { name: "接続先との不一致", count: 260, percentage: 10.8 },
      { name: "人への不要な確認と報告の不備", count: 229, percentage: 9.5 },
      { name: "許可のない操作と範囲外の操作", count: 122, percentage: 5.1 },
      { name: "同時実行の衝突", count: 102, percentage: 4.2 },
      { name: "利用枠と費用", count: 77, percentage: 3.2 },
      { name: "計算機の資源の不足", count: 50, percentage: 2.1 },
      { name: "社外への連絡の誤り", count: 50, percentage: 2.1 },
      { name: "情報の取り扱い", count: 35, percentage: 1.5 },
      { name: "その他", count: 148, percentage: 6.2 },
    ],
    months: [
      { month: "1月", count: 3 },
      { month: "2月", count: 2 },
      { month: "3月", count: 34 },
      { month: "4月", count: 13 },
      { month: "5月", count: 130 },
      { month: "6月", count: 183 },
      { month: "7月", count: 109 },
      { month: "8月", count: 278 },
      { month: "9月", count: 444 },
      { month: "10月", count: 465 },
      { month: "11月", count: 208 },
      { month: "12月", count: 534 },
    ],
    total: 2403,
    perMonthAverage: 6.6,
    lastQuarterCauseTotal: 207,
    lastQuarterTotal: 1207,
    lastQuarterDailyAverage: 13.1,
  };
}
