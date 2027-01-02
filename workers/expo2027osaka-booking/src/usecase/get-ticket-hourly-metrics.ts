import { buildHourlyMetrics, type HourlyMetricRow } from "../domain/hourly-metrics.ts";
import type { BookingDependencies } from "./booking-dependencies.ts";

export type TicketHourlyMetrics = {
  generatedAtIso: string;
  hours: HourlyMetricRow[];
};

export const getTicketHourlyMetrics = (deps: BookingDependencies): TicketHourlyMetrics => ({
  generatedAtIso: new Date(deps.clock.nowEpochMilliseconds()).toISOString(),
  hours: buildHourlyMetrics({
    eventCounts: deps.store.countTicketHourlyEvents(),
    reservations: deps.store
      .listActiveReservations()
      .filter((reservation) => reservation.status === "confirmed")
      .map((reservation) => ({
        reservedAtIso: reservation.reservedAtIso,
        benefitApplied: reservation.benefitApplied,
      })),
  }),
});
