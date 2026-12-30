export type BenefitStatus = "open" | "expired" | "full" | "used" | "invalid";

export type InterviewSlotView = {
  startsAtIso: string;
};

export type SlotDayGroup = {
  dateKey: string;
  label: string;
  startsAtIsos: string[];
};

const japanTimeZone = "Asia/Tokyo";

export const formatCountdown = (remainingSeconds: number): string => {
  const clamped = Math.max(0, Math.floor(remainingSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
};

export const halfMonthlyFeeYen = (monthlyFeeYen: number): number =>
  monthlyFeeYen / 2;

export const formatYen = (amount: number): string =>
  `${amount.toLocaleString("ja-JP")}円`;

const japanDateParts = (iso: string) => {
  const parts = new Intl.DateTimeFormat("ja-JP", {
    timeZone: japanTimeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return {
    dateKey: `${read("year")}-${read("month").padStart(2, "0")}-${read("day").padStart(2, "0")}`,
    dateLabel: `${read("month")}月${read("day")}日（${read("weekday")}）`,
    timeLabel: `${read("hour")}:${read("minute")}`,
  };
};

export const formatJapanDateTime = (
  iso: string,
): { dateLabel: string; timeLabel: string } => {
  const { dateLabel, timeLabel } = japanDateParts(iso);
  return { dateLabel, timeLabel };
};

export const groupSlotsByJapanDate = (
  slots: InterviewSlotView[],
): SlotDayGroup[] => {
  const groups = new Map<string, SlotDayGroup>();
  for (const slot of slots) {
    const { dateKey, dateLabel } = japanDateParts(slot.startsAtIso);
    const group = groups.get(dateKey) ?? {
      dateKey,
      label: dateLabel,
      startsAtIsos: [],
    };
    group.startsAtIsos.push(slot.startsAtIso);
    groups.set(dateKey, group);
  }
  return [...groups.values()];
};

export const benefitHeadlineFor = (status: BenefitStatus): string | null => {
  switch (status) {
    case "open":
      return null;
    case "full":
      return "半額の10社は受付を終了しました";
    case "expired":
      return "半額の受付は終了しました";
    case "used":
    case "invalid":
      return null;
  }
};

export const visibleDayCount = 5;

export const priceLinesFor = (input: {
  monthlyFeeYen: number;
  caseStudyConsent: boolean;
}): string[] =>
  input.caseStudyConsent
    ? [
        `最初の3か月 月額 ${formatYen(halfMonthlyFeeYen(input.monthlyFeeYen))}（税抜）`,
        `その後 月額 ${formatYen(input.monthlyFeeYen)}（税抜）`,
      ]
    : [`月額 ${formatYen(input.monthlyFeeYen)}（税抜）`];

export type BenefitNotAppliedReason =
  "no-consent" | "window-expired" | "seats-full" | "company-already-used";

export const regularBookingMessageFor = (input: {
  reason: BenefitNotAppliedReason | null;
  monthlyFeeYen: number;
}): string => {
  const regularFee = `通常の月額（${formatYen(input.monthlyFeeYen)}・税抜）での予約です。`;
  switch (input.reason) {
    case "company-already-used":
      return `半額は1社1名のため、${regularFee}`;
    case "window-expired":
      return `10分を過ぎたため、${regularFee}`;
    case "seats-full":
      return `半額の10社に届いたため、${regularFee}`;
    case "no-consent":
    case null:
      return regularFee;
  }
};
