export const millisecondsPerMinute = 60 * 1000;
export const millisecondsPerDay = 24 * 60 * millisecondsPerMinute;
const japanOffsetMilliseconds = 9 * 60 * millisecondsPerMinute;

export const jstDateKey = (epochMilliseconds: number): string =>
  new Date(epochMilliseconds + japanOffsetMilliseconds).toISOString().slice(0, 10);

export const jstMidnightEpochMilliseconds = (epochMilliseconds: number): number =>
  Math.floor((epochMilliseconds + japanOffsetMilliseconds) / millisecondsPerDay) *
    millisecondsPerDay -
  japanOffsetMilliseconds;
