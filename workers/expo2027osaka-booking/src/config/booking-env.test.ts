import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { aiInterviewEnabledFrom, requiredInterviewEnvironment, type BookingEnv } from "./booking-env.ts";
import { bookingConfig } from "../app/booking-dependencies-from-env.ts";

const interviewVariables = [
  "INTERVIEW_HOST_CALENDAR_IDS",
  "INTERVIEW_EVENT_CALENDAR_ID",
  "INTERVIEW_HOST_EMAILS",
] as const;

const completeEnv = (): BookingEnv => ({
  EXPO_RESERVATION_OBJECT: {} as DurableObjectNamespace,
  TICKET_SIGNING_KEY: "signing-key-for-test",
  CORS_ALLOWED_ORIGINS: "https://uminoseisaku.com",
  INTERVIEW_HOST_CALENDAR_IDS: "host-a@example.com",
  INTERVIEW_EVENT_CALENDAR_ID: "event-calendar@example.com",
  INTERVIEW_HOST_EMAILS: "host-a@example.com",
});

describe("requiredInterviewEnvironment", () => {
  it("is ok when every interview variable is set", () => {
    expect(requiredInterviewEnvironment(completeEnv())).toMatchObject({ ok: true });
  });

  it.each(interviewVariables)("reports %s when it is empty", (name) => {
    const env = { ...completeEnv(), [name]: "" };
    expect(requiredInterviewEnvironment(env)).toEqual({ ok: false, missing: [name] });
  });

  it("lists every missing interview variable", () => {
    const env = { ...completeEnv(), INTERVIEW_HOST_CALENDAR_IDS: "", INTERVIEW_HOST_EMAILS: "" };
    const result = requiredInterviewEnvironment(env);
    expect(result.ok).toBe(false);
    expect(result).toEqual({
      ok: false,
      missing: expect.arrayContaining(["INTERVIEW_HOST_CALENDAR_IDS", "INTERVIEW_HOST_EMAILS"]),
    });
    expect(result).toMatchObject({ missing: expect.not.arrayContaining(["INTERVIEW_EVENT_CALENDAR_ID"]) });
  });
});

describe("wrangler.jsonc vars", () => {
  it("declares none of the interview secrets", () => {
    const wranglerPath = resolve(__dirname, "../../wrangler.jsonc");
    const jsonText = readFileSync(wranglerPath, "utf8")
      .split("\n")
      .filter((line) => !line.trim().startsWith("//"))
      .join("\n");
    const config = JSON.parse(jsonText) as { vars?: Record<string, unknown> };
    const declared = Object.keys(config.vars ?? {});
    for (const name of interviewVariables) {
      expect(declared).not.toContain(name);
    }
  });
});

describe("aiInterviewEnabledFrom", () => {
  it.each([
    { value: "true", expected: true },
    { value: "false", expected: false },
    { value: "TRUE", expected: false },
    { value: "1", expected: false },
    { value: "", expected: false },
    { value: undefined, expected: false },
  ])("maps AI_INTERVIEW_ENABLED=$value to $expected", ({ value, expected }) => {
    expect(aiInterviewEnabledFrom({ ...completeEnv(), AI_INTERVIEW_ENABLED: value })).toBe(expected);
  });
});

describe("bookingConfig AI interview defaults", () => {
  it("uses the required Japan-time window and concurrency limit while disabled", () => {
    expect(bookingConfig).toMatchObject({
      aiInterviewEnabled: false,
      aiOpeningHourJst: 0,
      aiClosingHourJst: 24,
      aiConcurrentLimit: 3,
    });
  });
});
