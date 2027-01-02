export type BookingEnv = {
  EXPO_RESERVATION_OBJECT: DurableObjectNamespace;
  TICKET_SIGNING_KEY: string;
  CORS_ALLOWED_ORIGINS: string;
  INTERVIEW_HOST_CALENDAR_IDS: string;
  INTERVIEW_EVENT_CALENDAR_ID: string;
  INTERVIEW_HOST_EMAILS: string;
  GOOGLE_CALENDAR_API_BASE?: string;
  GOOGLE_OAUTH_CLIENT_ID?: string;
  GOOGLE_OAUTH_CLIENT_SECRET?: string;
  GOOGLE_OAUTH_REFRESH_TOKEN?: string;
  GOOGLE_OAUTH_TOKEN_ENDPOINT?: string;
  HOURLY_METRICS_READ_KEY?: string;
  STAFF_ACCESS_KEY?: string;
  CLOUDPRNT_BASIC_AUTH_PASSWORD?: string;
  AI_INTERVIEW_ENABLED?: string;
};

export const aiInterviewEnabledFrom = (env: BookingEnv): boolean => env.AI_INTERVIEW_ENABLED === "true";

export const splitCommaList = (value: string | undefined): string[] =>
  (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

export const allowedOriginsFrom = (env: BookingEnv): string[] =>
  splitCommaList(env.CORS_ALLOWED_ORIGINS);

export type RequiredInterviewEnvironment =
  | { ok: true; hostCalendarIds: string[]; eventCalendarId: string; hostEmails: string[] }
  | { ok: false; missing: string[] };

export const requiredInterviewEnvironment = (env: BookingEnv): RequiredInterviewEnvironment => {
  const hostCalendarIds = splitCommaList(env.INTERVIEW_HOST_CALENDAR_IDS);
  const eventCalendarId = (env.INTERVIEW_EVENT_CALENDAR_ID ?? "").trim();
  const hostEmails = splitCommaList(env.INTERVIEW_HOST_EMAILS);
  const missing: string[] = [];
  if (hostCalendarIds.length === 0) missing.push("INTERVIEW_HOST_CALENDAR_IDS");
  if (eventCalendarId.length === 0) missing.push("INTERVIEW_EVENT_CALENDAR_ID");
  if (hostEmails.length === 0) missing.push("INTERVIEW_HOST_EMAILS");
  if (missing.length > 0) return { ok: false, missing };
  return { ok: true, hostCalendarIds, eventCalendarId, hostEmails };
};
