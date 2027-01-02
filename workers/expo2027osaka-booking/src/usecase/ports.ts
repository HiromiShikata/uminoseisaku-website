import type { BusyInterval } from "../domain/interview-slot.ts";
import type { InterviewReservation, InterviewKind } from "../domain/interview-reservation.ts";
import type {
  TicketHourlyEventCount,
  TicketHourlyEventKind,
} from "../domain/hourly-metrics.ts";
import type { TicketPrintJob } from "../domain/ticket-print-job.ts";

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
  aiConcurrentLimit?: number;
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
  recordTicketFirstEvent(input: {
    hourIso: string;
    kind: TicketHourlyEventKind;
    ticketCode: string;
  }): void;
  countTicketHourlyEvents(): TicketHourlyEventCount[];
  insertTicketPrintJob(job: TicketPrintJob): void;
  findTicketPrintJob(jobToken: string): TicketPrintJob | null;
  listTicketPrintJobs(): TicketPrintJob[];
  updateTicketPrintJob(job: TicketPrintJob): void;
  allocateTicketSerial(maximumSerial: number): number | null;
  recordPrinterPoll(input: { printerLastPollEpochMilliseconds: number; printerLastStatusCode: string }): void;
  getPrinterPoll(): { printerLastPollEpochMilliseconds: number | null; printerLastStatusCode: string | null };
  saveExitStaffMessage(message: string): void;
  getExitStaffMessage(): string;
};

export type CreateInterviewEventInput = {
  requestId: string;
  startEpochMilliseconds: number;
  durationMinutes: number;
  summary: string;
  description: string;
  attendeeEmails: string[];
  privateProperties?: InterviewEventPrivateProperties;
  interviewKind: InterviewKind;
  meetUrl?: string | null;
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
