import {
  jstDateKey,
  millisecondsPerDay,
  millisecondsPerMinute,
} from "./jst-time.ts";

export type InterviewBookingConfig = {
  interviewMinutes: number;
  dailyLimit: number;
  leadTimeMinutes: number;
  openingHourJst: number;
  closingHourJst: number;
  benefitLimit: number;
  benefitWindowSeconds: number;
  firstBookableDayJst: string;
  lastBookableDayJst: string;
  excludedDaysJst: string[];
  pendingReservationTimeoutSeconds: number;
  aiInterviewEnabled: boolean;
  aiOpeningHourJst: number;
  aiClosingHourJst: number;
  aiConcurrentLimit: number;
};

export type BusyInterval = {
  startEpochMilliseconds: number;
  endEpochMilliseconds: number;
};

const japanStartOfDayEpochMilliseconds = (dayJst: string): number =>
  Date.parse(`${dayJst}T00:00:00+09:00`);

const isBookableDayStart = (dayStartEpochMilliseconds: number, config: InterviewBookingConfig): boolean => {
  const weekday = new Date(dayStartEpochMilliseconds + 9 * 60 * millisecondsPerMinute).getUTCDay();
  const isWeekend = weekday === 0 || weekday === 6;
  return !isWeekend && !config.excludedDaysJst.includes(jstDateKey(dayStartEpochMilliseconds));
};

export const bookableDayStartsEpochMilliseconds = (config: InterviewBookingConfig): number[] => {
  const first = japanStartOfDayEpochMilliseconds(config.firstBookableDayJst);
  const last = japanStartOfDayEpochMilliseconds(config.lastBookableDayJst);
  const starts: number[] = [];
  for (let dayStart = first; dayStart <= last; dayStart += millisecondsPerDay) {
    if (isBookableDayStart(dayStart, config)) starts.push(dayStart);
  }
  return starts;
};

export const bookableWindowEpochMilliseconds = (config: InterviewBookingConfig): {
  fromEpochMilliseconds: number;
  toEpochMilliseconds: number;
} => ({
  fromEpochMilliseconds: japanStartOfDayEpochMilliseconds(config.firstBookableDayJst),
  toEpochMilliseconds: japanStartOfDayEpochMilliseconds(config.lastBookableDayJst) + millisecondsPerDay,
});

export const candidateInterviewStartsEpochMilliseconds = (
  nowEpochMilliseconds: number,
  config: InterviewBookingConfig,
): number[] => {
  const earliestStart = nowEpochMilliseconds + config.leadTimeMinutes * millisecondsPerMinute;
  const starts: number[] = [];
  for (const dayStart of bookableDayStartsEpochMilliseconds(config)) {
    for (
      let minuteOfDay = config.openingHourJst * 60;
      minuteOfDay + config.interviewMinutes <= config.closingHourJst * 60;
      minuteOfDay += config.interviewMinutes
    ) {
      const start = dayStart + minuteOfDay * millisecondsPerMinute;
      if (start >= earliestStart) starts.push(start);
    }
  }
  return starts;
};

export const aiInterviewStartsEpochMilliseconds = (
  nowEpochMilliseconds: number,
  config: InterviewBookingConfig,
): number[] => {
  if (!config.aiInterviewEnabled) return [];
  const first = japanStartOfDayEpochMilliseconds(config.firstBookableDayJst);
  const last = japanStartOfDayEpochMilliseconds(config.lastBookableDayJst);
  const earliestStart = nowEpochMilliseconds + config.leadTimeMinutes * millisecondsPerMinute;
  const starts: number[] = [];
  for (let dayStart = first; dayStart <= last; dayStart += millisecondsPerDay) {
    for (let minuteOfDay = config.aiOpeningHourJst * 60;
      minuteOfDay + config.interviewMinutes <= config.aiClosingHourJst * 60;
      minuteOfDay += config.interviewMinutes) {
      const start = dayStart + minuteOfDay * millisecondsPerMinute;
      if (start >= earliestStart) starts.push(start);
    }
  }
  return starts;
};

export const overlapsBusyInterval = (
  startEpochMilliseconds: number,
  durationMinutes: number,
  busy: BusyInterval[],
): boolean => {
  const endEpochMilliseconds = startEpochMilliseconds + durationMinutes * millisecondsPerMinute;
  return busy.some(
    (interval) =>
      interval.startEpochMilliseconds < endEpochMilliseconds &&
      startEpochMilliseconds < interval.endEpochMilliseconds,
  );
};

export const pendingCutoffIso = (nowEpochMilliseconds: number, config: InterviewBookingConfig): string =>
  new Date(nowEpochMilliseconds - config.pendingReservationTimeoutSeconds * 1000).toISOString();
