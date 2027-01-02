import { createInMemoryExpoReservationStore } from "../adapter/in-memory/in-memory-expo-reservation-store.ts";
import { applicantRoles } from "../config/applicants.ts";
import { bookingConfig } from "../app/booking-dependencies-from-env.ts";
import type { BusyInterval, InterviewBookingConfig } from "../domain/interview-slot.ts";
import { issueTicketCode } from "../domain/ticket-code.ts";
import type { BookingDependencies } from "../usecase/booking-dependencies.ts";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type {
  CreateInterviewEventInput,
  CreatedInterviewEvent,
  InterviewCalendarPort,
} from "../usecase/ports.ts";

export const fixedNowEpochMilliseconds = Date.parse("2027-01-13T00:00:00.000Z");
export const testSigningKey = "test-signing-key-for-unit-tests";
export const testApplicantSlug = applicantRoles[0].slug;
const testWindowConfig: InterviewBookingConfig = {
  ...bookingConfig,
  dailyLimit: 3,
  firstBookableDayJst: "2027-01-13",
  lastBookableDayJst: "2027-03-31",
  excludedDaysJst: [],
};

export const testHostEmails = ["host@example.com"];

export const ticketIssuedSecondsAgo = async (ageSeconds: number, serial = 1): Promise<string> =>
  issueTicketCode({
    issuedAtEpochSeconds: Math.floor(fixedNowEpochMilliseconds / 1000) - ageSeconds,
    serial,
    signingKey: testSigningKey,
  });

export type BusyQuery = {
  fromEpochMilliseconds: number;
  toEpochMilliseconds: number;
};

export type FakeCalendar = InterviewCalendarPort & {
  createdEvents: CreateInterviewEventInput[];
  busyQueries: BusyQuery[];
  failNextCreate: boolean;
};

export const createFakeCalendar = (busy: BusyInterval[] = []): FakeCalendar => {
  let counter = 0;
  const calendar: FakeCalendar = {
    createdEvents: [],
    busyQueries: [],
    failNextCreate: false,
    listBusyIntervals: async (fromEpochMilliseconds, toEpochMilliseconds) => {
      calendar.busyQueries.push({ fromEpochMilliseconds, toEpochMilliseconds });
      return busy;
    },
    createInterviewEvent: async (input): Promise<CreatedInterviewEvent> => {
      calendar.createdEvents.push(input);
      if (calendar.failNextCreate) {
        calendar.failNextCreate = false;
        throw new Error("fake calendar failure");
      }
      counter += 1;
      return {
        calendarEventId: `event-${counter}`,
        meetUrl: `https://meet.example.com/fake-${counter}`,
      };
    },
  };
  return calendar;
};

export const createTestDependencies = (
  options: {
    busy?: BusyInterval[];
    config?: InterviewBookingConfig;
    nowEpochMilliseconds?: number;
  } = {},
): { deps: BookingDependencies; store: ReturnType<typeof createInMemoryExpoReservationStore>; calendar: FakeCalendar } => {
  const store = createInMemoryExpoReservationStore();
  const calendar = createFakeCalendar(options.busy);
  const nowEpochMilliseconds = options.nowEpochMilliseconds ?? fixedNowEpochMilliseconds;
  let printJobTokenCounter = 0;
  const deps: BookingDependencies = {
    ticketSigningKey: testSigningKey,
    clock: { nowEpochMilliseconds: () => nowEpochMilliseconds },
    store,
    calendar,
    config: options.config ?? testWindowConfig,
    applicants: applicantRoles,
    hostEmails: testHostEmails,
    newPrintJobToken: () => `job-token-${++printJobTokenCounter}`,
    cloudPrntBasicAuthPassword: "test-printer-password",
    staffAccessKey: "test-staff-key",
    ticketLabelTemplatePng: new Uint8Array(readFileSync(resolve(process.cwd(), "assets/ticket-label-template.png"))),
  };
  return { deps, store, calendar };
};

export const reservationInput = (ticketCode: string, overrides: Partial<{
  applicantSlug: string;
  startsAtIso: string;
  companyName: string;
  email: string;
  caseStudyConsent: boolean;
  interviewKind: "human" | "ai";
}> = {}) => ({
  ticketCode,
  applicantSlug: overrides.applicantSlug ?? testApplicantSlug,
  startsAtIso: overrides.startsAtIso ?? (overrides.interviewKind === "ai" ? "2027-01-22T00:00:00.000Z" : "2027-01-13T05:00:00.000Z"),
  companyName: overrides.companyName ?? "株式会社テスト商事",
  personName: "テスト 太郎",
  email: overrides.email ?? "taro@example.com",
  caseStudyConsent: overrides.caseStudyConsent ?? true,
  interviewKind: overrides.interviewKind ?? "human",
});
