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
};

export function readAiAgentFailures2026Figures(): AiAgentFailures2026Figures {
  return {
    causes: [
      { name: "誤った報告と誤検知", count: 601, percentage: 28.6 },
      { name: "作業の停止と未完了", count: 333, percentage: 15.8 },
      { name: "指示と規則の不備", count: 265, percentage: 12.6 },
      { name: "接続先との不一致", count: 210, percentage: 10.0 },
      { name: "人への不要な確認と報告の不備", count: 171, percentage: 8.1 },
      { name: "許可のない操作と範囲外の操作", count: 102, percentage: 4.8 },
      { name: "同時実行の衝突", count: 93, percentage: 4.4 },
      { name: "利用枠と費用", count: 65, percentage: 3.1 },
      { name: "計算機の資源の不足", count: 45, percentage: 2.1 },
      { name: "社外への連絡の誤り", count: 45, percentage: 2.1 },
      { name: "情報の取り扱い", count: 27, percentage: 1.3 },
      { name: "その他", count: 148, percentage: 7.0 },
    ],
    months: [
      { month: "1月", count: 0 },
      { month: "2月", count: 2 },
      { month: "3月", count: 25 },
      { month: "4月", count: 4 },
      { month: "5月", count: 65 },
      { month: "6月", count: 134 },
      { month: "7月", count: 105 },
      { month: "8月", count: 253 },
      { month: "9月", count: 437 },
      { month: "10月", count: 449 },
      { month: "11月", count: 176 },
      { month: "12月", count: 455 },
    ],
  };
}
