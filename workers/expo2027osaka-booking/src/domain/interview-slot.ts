import {
  jstMidnightEpochMilliseconds,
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
  slotSearchDays: number;
};

export type BusyInterval = {
  startEpochMilliseconds: number;
  endEpochMilliseconds: number;
};

export const candidateInterviewStartsEpochMilliseconds = (
  nowEpochMilliseconds: number,
  config: InterviewBookingConfig,
): number[] => {
  const firstDayStart = jstMidnightEpochMilliseconds(nowEpochMilliseconds);
  const earliestStart = nowEpochMilliseconds + config.leadTimeMinutes * millisecondsPerMinute;
  const starts: number[] = [];
  for (let day = 0; day < config.slotSearchDays; day++) {
    for (
      let minuteOfDay = config.openingHourJst * 60;
      minuteOfDay + config.interviewMinutes <= config.closingHourJst * 60;
      minuteOfDay += config.interviewMinutes
    ) {
      const start =
        firstDayStart +
        day * millisecondsPerDay +
        minuteOfDay * millisecondsPerMinute;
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
