import {
  bookableWindowEpochMilliseconds,
  candidateInterviewStartsEpochMilliseconds,
  overlapsBusyInterval,
  pendingCutoffIso,
} from "../domain/interview-slot.ts";
import { jstDateKey } from "../domain/jst-time.ts";
import type { BookingDependencies } from "./booking-dependencies.ts";

export type InterviewSlotsResult = {
  interviewMinutes: number;
  slotStartsIso: string[];
};

export const listInterviewSlots = async (
  deps: BookingDependencies,
): Promise<InterviewSlotsResult> => {
  const nowEpochMilliseconds = deps.clock.nowEpochMilliseconds();
  deps.store.releaseStalePendingReservations(pendingCutoffIso(nowEpochMilliseconds, deps.config));
  const candidates = candidateInterviewStartsEpochMilliseconds(
    nowEpochMilliseconds,
    deps.config,
  );
  if (candidates.length === 0) {
    return { interviewMinutes: deps.config.interviewMinutes, slotStartsIso: [] };
  }
  const window = bookableWindowEpochMilliseconds(deps.config);
  const busy = await deps.calendar.listBusyIntervals(window.fromEpochMilliseconds, window.toEpochMilliseconds);
  const active = deps.store.listActiveReservations();
  const takenStarts = new Set(active.map((reservation) => Date.parse(reservation.startsAtIso)));
  const countByJstDate = new Map<string, number>();
  for (const reservation of active) {
    countByJstDate.set(
      reservation.jstDate,
      (countByJstDate.get(reservation.jstDate) ?? 0) + 1,
    );
  }
  const slotStartsIso = candidates
    .filter((start) => !takenStarts.has(start))
    .filter((start) => (countByJstDate.get(jstDateKey(start)) ?? 0) < deps.config.dailyLimit)
    .filter((start) => !overlapsBusyInterval(start, deps.config.interviewMinutes, busy))
    .map((start) => new Date(start).toISOString());
  return { interviewMinutes: deps.config.interviewMinutes, slotStartsIso };
};
