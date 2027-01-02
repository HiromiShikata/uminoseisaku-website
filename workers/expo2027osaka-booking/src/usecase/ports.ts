import type { BusyInterval } from "../domain/interview-slot.ts";
import type { InterviewReservation } from "../domain/interview-reservation.ts";
import type {
  TicketHourlyEventCount,
  TicketHourlyEventKind,
} from "../domain/hourly-metrics.ts";

export class InterviewCalendarAuthError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export type InsertReservationOutcome =
  | { kind: "inserted" }
  | { kind: "ticket-already-reserved" }
  | { kind: "slot-taken" }
  | { kind: "daily-limit-reached" }
  | { kind: "benefit-seats-full" }
  | { kind: "benefit-already-used" };

export type ReservationLimits = {
  dailyLimit: number;
  benefitLimit: number;
};

export type ExpoReservationStore = {
  findReservation(ticketCode: string): InterviewReservation | null;
  listActiveReservations(): InterviewReservation[];
  listBenefitApplicantSlugs(): string[];
  countBenefitSeatsTaken(): number;
  insertPendingReservation(input: {
    reservation: InterviewReservation;
    benefitKeyHashes: string[];
    limits: ReservationLimits;
  }): InsertReservationOutcome;
  confirmReservation(input: {
    ticketCode: string;
    calendarEventId: string;
    meetUrl: string | null;
  }): void;
  releasePendingReservation(ticketCode: string): void;
  releaseStalePendingReservations(cutoffIso: string): void;
  recordTicketHourlyEvent(input: {
    hourIso: string;
    kind: TicketHourlyEventKind;
    ticketCode: string;
  }): void;
  countTicketHourlyEvents(): TicketHourlyEventCount[];
};

export type CreateInterviewEventInput = {
  requestId: string;
  startEpochMilliseconds: number;
  durationMinutes: number;
  summary: string;
  description: string;
  attendeeEmails: string[];
  privateProperties?: InterviewEventPrivateProperties;
};

export type InterviewEventPrivateProperties = {
  companyName: string;
  personName: string;
  ticketCode: string;
};

export type CreatedInterviewEvent = {
  calendarEventId: string;
  meetUrl: string | null;
};

export type InterviewCalendarPort = {
  listBusyIntervals(
    fromEpochMilliseconds: number,
    toEpochMilliseconds: number,
  ): Promise<BusyInterval[]>;
  createInterviewEvent(input: CreateInterviewEventInput): Promise<CreatedInterviewEvent>;
};

export type BookingClock = {
  nowEpochMilliseconds(): number;
};
