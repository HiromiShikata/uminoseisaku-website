import type { InterviewBookingConfig } from "../domain/interview-slot.ts";
import { createGoogleCalendarInterviewAdapter } from "../adapter/google-calendar/google-calendar-interview-adapter.ts";
import {
  createRefreshTokenAccessTokenProvider,
  type AccessTokenProvider,
} from "../adapter/google-calendar/access-token-provider.ts";
import type { BookingEnv } from "../config/booking-env.ts";
import { aiInterviewEnabledFrom, requiredInterviewEnvironment } from "../config/booking-env.ts";
import { applicantRoles } from "../config/applicants.ts";
import type { BookingDependencies } from "../usecase/booking-dependencies.ts";
import type { ExpoReservationStore } from "../usecase/ports.ts";
import ticketLabelTemplatePng from "../../assets/ticket-label-template.png";

export const bookingConfig: InterviewBookingConfig = {
  interviewMinutes: 30,
  dailyLimit: 1,
  leadTimeMinutes: 4 * 60,
  openingHourJst: 10,
  closingHourJst: 19,
  benefitLimit: 10,
  benefitWindowSeconds: 10 * 60,
  firstBookableDayJst: "2027-01-22",
  lastBookableDayJst: "2027-02-19",
  excludedDaysJst: ["2027-02-11"],
  pendingReservationTimeoutSeconds: 120,
  aiOpeningHourJst: 0,
  aiClosingHourJst: 24,
  aiConcurrentLimit: 3,
  aiInterviewEnabled: false,
};

const accessTokenProviderFrom = (env: BookingEnv): AccessTokenProvider => {
  if (env.GOOGLE_OAUTH_REFRESH_TOKEN !== undefined) {
    return createRefreshTokenAccessTokenProvider({
      clientId: env.GOOGLE_OAUTH_CLIENT_ID ?? "",
      clientSecret: env.GOOGLE_OAUTH_CLIENT_SECRET ?? "",
      refreshToken: env.GOOGLE_OAUTH_REFRESH_TOKEN,
      tokenEndpoint: env.GOOGLE_OAUTH_TOKEN_ENDPOINT ?? "https://oauth2.googleapis.com/token",
      fetchFn: (input, init) => fetch(input, init),
      nowEpochMilliseconds: () => Date.now(),
    });
  }
  throw new Error("GOOGLE_OAUTH_REFRESH_TOKEN is required");
};

export const bookingDependenciesFromEnv = (input: {
  env: BookingEnv;
  store: ExpoReservationStore;
}): BookingDependencies => {
  const { env, store } = input;
  const interview = requiredInterviewEnvironment(env);
  if (!interview.ok) throw new Error(`interview environment is missing ${interview.missing.join(", ")}`);
  const randomToken = (): string => {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  };
  return {
    ticketSigningKey: env.TICKET_SIGNING_KEY,
    clock: { nowEpochMilliseconds: () => Date.now() },
    store,
    calendar: createGoogleCalendarInterviewAdapter({
      config: {
        apiBaseUrl: env.GOOGLE_CALENDAR_API_BASE ?? "https://www.googleapis.com/calendar/v3",
        hostCalendarIds: interview.hostCalendarIds,
        eventCalendarId: interview.eventCalendarId,
        timeZone: "Asia/Tokyo",
      },
      tokens: accessTokenProviderFrom(env),
      fetchFn: (input, init) => fetch(input, init),
    }),
    config: { ...bookingConfig, aiInterviewEnabled: aiInterviewEnabledFrom(env) },
    applicants: applicantRoles,
    hostEmails: interview.hostEmails,
    hourlyMetricsReadKey: env.HOURLY_METRICS_READ_KEY,
    newPrintJobToken: randomToken,
    cloudPrntBasicAuthPassword: env.CLOUDPRNT_BASIC_AUTH_PASSWORD ?? "",
    staffAccessKey: env.STAFF_ACCESS_KEY ?? "",
    ticketLabelTemplatePng,
  };
};
