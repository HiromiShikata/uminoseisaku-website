export type BookingEnv = {
  EXPO_RESERVATION_OBJECT: DurableObjectNamespace;
  TICKET_SIGNING_KEY: string;
  CORS_ALLOWED_ORIGINS: string;
  INTERVIEW_HOST_CALENDAR_IDS: string;
  INTERVIEW_EVENT_CALENDAR_ID: string;
  INTERVIEW_HOST_EMAILS: string;
  GOOGLE_CALENDAR_API_BASE?: string;
  GOOGLE_ACCESS_TOKEN?: string;
  GOOGLE_OAUTH_CLIENT_ID?: string;
  GOOGLE_OAUTH_CLIENT_SECRET?: string;
  GOOGLE_OAUTH_REFRESH_TOKEN?: string;
  GOOGLE_OAUTH_TOKEN_ENDPOINT?: string;
};

export const splitCommaList = (value: string | undefined): string[] =>
  (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

export const allowedOriginsFrom = (env: BookingEnv): string[] =>
  splitCommaList(env.CORS_ALLOWED_ORIGINS);
