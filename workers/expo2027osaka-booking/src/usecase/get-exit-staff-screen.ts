import { hourIsoOf } from "../domain/hourly-metrics.ts";
import { printerSilenceLimitMilliseconds } from "../domain/ticket-print-job.ts";
import type { BookingDependencies } from "./booking-dependencies.ts";
import { getTicketHourlyMetrics } from "./get-ticket-hourly-metrics.ts";

export type HourCount = {
  hourIso: string;
  printed: number;
  qrOpened: number;
  reserved: number;
};

export type ExitStaffScreen = {
  generatedAtIso: string;
  hours: { current: HourCount; previous: HourCount };
  printerResponding: boolean;
  printerLastStatusCode: string | null;
  exitStaffMessage: string;
};

const emptyHour = (hourIso: string): HourCount => ({ hourIso, printed: 0, qrOpened: 0, reserved: 0 });

export const getExitStaffScreen = async (deps: BookingDependencies, input: { nowEpochMilliseconds: number }): Promise<ExitStaffScreen> => {
  const currentHourIso = hourIsoOf(input.nowEpochMilliseconds);
  const previousHourIso = hourIsoOf(input.nowEpochMilliseconds - 3_600_000);
  const metrics = getTicketHourlyMetrics(deps).hours;
  const toHourCount = (hourIso: string): HourCount => {
    const row = metrics.find((candidate) => candidate.hourIso === hourIso);
    return row === undefined ? emptyHour(hourIso) : { hourIso, printed: row.printed, qrOpened: row.qrOpened, reserved: row.reservedBenefit + row.reservedRegular };
  };
  const poll = deps.store.getPrinterPoll();
  return {
    generatedAtIso: new Date(input.nowEpochMilliseconds).toISOString(),
    hours: { current: toHourCount(currentHourIso), previous: toHourCount(previousHourIso) },
    printerResponding: poll.printerLastPollEpochMilliseconds !== null && input.nowEpochMilliseconds - poll.printerLastPollEpochMilliseconds <= printerSilenceLimitMilliseconds,
    printerLastStatusCode: poll.printerLastStatusCode,
    exitStaffMessage: deps.store.getExitStaffMessage(),
  };
};
