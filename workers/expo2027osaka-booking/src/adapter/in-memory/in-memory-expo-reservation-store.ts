import type { InterviewReservation } from "../../domain/interview-reservation.ts";
import type {
  TicketHourlyEventCount,
  TicketHourlyEventKind,
} from "../../domain/hourly-metrics.ts";
import type {
  ExpoReservationStore,
  InsertReservationOutcome,
} from "../../usecase/ports.ts";
import type { TicketPrintJob } from "../../domain/ticket-print-job.ts";

type StoredBenefitKey = { keyHash: string; ticketCode: string };
type StoredHourlyEvent = { hourIso: string; kind: TicketHourlyEventKind; ticketCode: string };

export const createInMemoryExpoReservationStore = (): ExpoReservationStore & {
  listAllReservations(): InterviewReservation[];
} => {
  const reservations = new Map<string, InterviewReservation>();
  const benefitKeys: StoredBenefitKey[] = [];
  const firstTicketEvents = new Map<string, StoredHourlyEvent>();
  const printJobs = new Map<string, TicketPrintJob>();
  let nextSerial = 1;
  let printerLastPollEpochMilliseconds: number | null = null;
  let printerLastStatusCode: string | null = null;
  let exitStaffMessage = "";

  const benefitSeatsTaken = () =>
    [...reservations.values()].filter((reservation) => reservation.benefitApplied).length;

  return {
    findReservation: (ticketCode) => reservations.get(ticketCode) ?? null,
    listActiveReservations: () => [...reservations.values()],
    listAllReservations: () => [...reservations.values()],
    listBenefitApplicantSlugs: () =>
      [...reservations.values()]
        .filter((reservation) => reservation.benefitApplied && reservation.status === "confirmed")
        .map((reservation) => reservation.applicantSlug),
    countBenefitSeatsTaken: benefitSeatsTaken,
    insertPendingReservation: ({ reservation, benefitKeyHashes, limits }): InsertReservationOutcome => {
      if (reservations.has(reservation.ticketCode)) return { kind: "ticket-already-reserved" };
      const active = [...reservations.values()].filter((stored) => stored.status === "pending" || stored.status === "confirmed");
      if (reservation.interviewKind === "ai") {
        const sameStart = active.filter((stored) => stored.interviewKind === "ai" && stored.startsAtIso === reservation.startsAtIso).length;
        if (sameStart >= (limits.aiConcurrentLimit ?? 3)) return { kind: "slot-taken" };
      } else {
        const sameStart = active.some((stored) => (stored.interviewKind ?? "human") === "human" && stored.startsAtIso === reservation.startsAtIso);
        if (sameStart) return { kind: "slot-taken" };
        const sameDay = active.filter((stored) => (stored.interviewKind ?? "human") === "human" && stored.jstDate === reservation.jstDate).length;
        if (sameDay >= limits.dailyLimit) return { kind: "daily-limit-reached" };
      }
      if (reservation.benefitApplied) {
        if (benefitSeatsTaken() >= limits.benefitLimit) return { kind: "benefit-seats-full" };
        const used = benefitKeyHashes.some((keyHash) =>
          benefitKeys.some((stored) => stored.keyHash === keyHash),
        );
        if (used) return { kind: "benefit-already-used" };
        for (const keyHash of benefitKeyHashes) {
          benefitKeys.push({ keyHash, ticketCode: reservation.ticketCode });
        }
      }
      reservations.set(reservation.ticketCode, reservation);
      return { kind: "inserted" };
    },
    confirmReservation: ({ ticketCode, calendarEventId, meetUrl }) => {
      const current = reservations.get(ticketCode);
      if (current === undefined) throw new Error(`no pending reservation for ${ticketCode}`);
      reservations.set(ticketCode, {
        ...current,
        status: "confirmed",
        calendarEventId,
        meetUrl,
      });
    },
    releaseStalePendingReservations: (cutoffIso) => {
      for (const [ticketCode, stored] of [...reservations.entries()]) {
        if (stored.status !== "pending" || stored.reservedAtIso > cutoffIso) continue;
        reservations.delete(ticketCode);
        for (let index = benefitKeys.length - 1; index >= 0; index--) {
          if (benefitKeys[index].ticketCode === ticketCode) benefitKeys.splice(index, 1);
        }
      }
    },
    releasePendingReservation: (ticketCode) => {
      const current = reservations.get(ticketCode);
      if (current === undefined || current.status !== "pending") return;
      reservations.delete(ticketCode);
      for (let index = benefitKeys.length - 1; index >= 0; index--) {
        if (benefitKeys[index].ticketCode === ticketCode) benefitKeys.splice(index, 1);
      }
    },
    recordTicketFirstEvent: ({ hourIso, kind, ticketCode }) => {
      const key = `${kind}|${ticketCode}`;
      if (!firstTicketEvents.has(key)) firstTicketEvents.set(key, { hourIso, kind, ticketCode });
    },
    countTicketHourlyEvents: () => {
      const counts = new Map<string, TicketHourlyEventCount>();
      for (const event of firstTicketEvents.values()) {
        const key = `${event.hourIso}|${event.kind}`;
        const current = counts.get(key);
        if (current === undefined) {
          counts.set(key, { hourIso: event.hourIso, kind: event.kind, count: 1 });
        } else {
          current.count += 1;
        }
      }
      return [...counts.values()];
    },
    insertTicketPrintJob: (job) => { printJobs.set(job.jobToken, job); },
    findTicketPrintJob: (jobToken) => printJobs.get(jobToken) ?? null,
    listTicketPrintJobs: () => [...printJobs.values()],
    updateTicketPrintJob: (job) => { printJobs.set(job.jobToken, job); },
    allocateTicketSerial: (maximumSerial) => {
      if (nextSerial > maximumSerial) return null;
      const serial = nextSerial;
      nextSerial += 1;
      return serial;
    },
    recordPrinterPoll: (input) => {
      printerLastPollEpochMilliseconds = input.printerLastPollEpochMilliseconds;
      printerLastStatusCode = input.printerLastStatusCode;
    },
    getPrinterPoll: () => ({ printerLastPollEpochMilliseconds, printerLastStatusCode }),
    saveExitStaffMessage: (message) => { exitStaffMessage = message; },
    getExitStaffMessage: () => exitStaffMessage,
  };
};
