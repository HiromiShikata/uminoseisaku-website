import {
  bookableWindowEpochMilliseconds,
  candidateInterviewStartsEpochMilliseconds,
  aiInterviewStartsEpochMilliseconds,
  overlapsBusyInterval,
  pendingCutoffIso,
} from "../domain/interview-slot.ts";
import { jstDateKey } from "../domain/jst-time.ts";
import type { BookingDependencies } from "./booking-dependencies.ts";

export type InterviewSlotsResult = {
  interviewMinutes: number;
  slotStartsIso: string[];
  aiInterviewEnabled: boolean;
  aiSlotStartsIso: string[];
};

export const listInterviewSlots = async (
  deps: BookingDependencies,
): Promise<InterviewSlotsResult> => {
  const nowEpochMilliseconds = deps.clock.nowEpochMilliseconds();
  if (!deps.config.aiInterviewEnabled) {
    deps.store.releaseStalePendingReservations(pendingCutoffIso(nowEpochMilliseconds, deps.config));
  }
  const candidates = candidateInterviewStartsEpochMilliseconds(
    nowEpochMilliseconds,
    deps.config,
  );
  const active = deps.store.listActiveReservations();
  const humanActive = active.filter((reservation) => (reservation.interviewKind ?? "human") === "human");
  const aiActive = active.filter((reservation) => reservation.interviewKind === "ai");
  const aiStarts = new Set(aiActive.map((reservation) => reservation.startsAtIso));
  const humanForDailyLimit = humanActive.filter((reservation) => !aiStarts.has(reservation.startsAtIso));
  const window = bookableWindowEpochMilliseconds(deps.config);
  const busy = candidates.length === 0
    ? []
    : await deps.calendar.listBusyIntervals(window.fromEpochMilliseconds, window.toEpochMilliseconds);
  const takenStarts = new Set(humanActive.map((reservation) => Date.parse(reservation.startsAtIso)));
  const countByJstDate = new Map<string, number>();
  for (const reservation of humanForDailyLimit) {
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
  const aiCounts = new Map<number, number>();
  for (const reservation of aiActive) {
    const start = Date.parse(reservation.startsAtIso);
    aiCounts.set(start, (aiCounts.get(start) ?? 0) + 1);
  }
  const aiSlotStartsIso = aiInterviewStartsEpochMilliseconds(nowEpochMilliseconds, deps.config)
    .filter((start) => (aiCounts.get(start) ?? 0) < deps.config.aiConcurrentLimit)
    .map((start) => new Date(start).toISOString());
  return { interviewMinutes: deps.config.interviewMinutes, slotStartsIso, aiInterviewEnabled: deps.config.aiInterviewEnabled, aiSlotStartsIso };
};
