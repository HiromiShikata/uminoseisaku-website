import type { InterviewBookingConfig } from "../domain/interview-slot.ts";
import type {
  BookingClock,
  ExpoReservationStore,
  InterviewCalendarPort,
} from "./ports.ts";

export type ApplicantRole = {
  slug: string;
  role: string;
  name: string;
};

export type BookingDependencies = {
  ticketSigningKey: string;
  clock: BookingClock;
  store: ExpoReservationStore;
  calendar: InterviewCalendarPort;
  config: InterviewBookingConfig;
  applicants: ApplicantRole[];
  hostEmails: string[];
  hourlyMetricsReadKey?: string;
  newPrintJobToken: () => string;
  cloudPrntBasicAuthPassword: string;
  staffAccessKey: string;
  ticketLabelTemplatePng: Uint8Array;
};
