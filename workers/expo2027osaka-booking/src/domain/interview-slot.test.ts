import { describe, expect, it } from "vitest";
import {
  aiInterviewStartsEpochMilliseconds,
  candidateInterviewStartsEpochMilliseconds,
  overlapsBusyInterval,
} from "./interview-slot.ts";
import { bookingConfig } from "../app/booking-dependencies-from-env.ts";

describe("candidateInterviewStartsEpochMilliseconds", () => {
  it("starts no earlier than the lead time and stays inside the opening hours in Japan time", () => {
    const now = Date.parse("2027-01-13T00:00:00.000Z");
    const starts = candidateInterviewStartsEpochMilliseconds(now, { ...bookingConfig, firstBookableDayJst: "2027-01-13", lastBookableDayJst: "2027-01-13", excludedDaysJst: [] });
    expect(new Date(starts[0]).toISOString()).toBe("2027-01-13T04:00:00.000Z");
    expect(new Date(starts[starts.length - 1]).toISOString()).toBe("2027-01-13T09:30:00.000Z");
  });
});

describe("overlapsBusyInterval", () => {
  const start = Date.parse("2027-01-13T05:00:00.000Z");
  it.each([
    { name: "same start", busy: [{ startEpochMilliseconds: start, endEpochMilliseconds: start + 60000 }], expected: true },
    { name: "busy ends exactly at start", busy: [{ startEpochMilliseconds: start - 3600000, endEpochMilliseconds: start }], expected: false },
    { name: "busy starts exactly at end of the 30 minutes", busy: [{ startEpochMilliseconds: start + 1800000, endEpochMilliseconds: start + 3600000 }], expected: false },
    { name: "no busy", busy: [], expected: false },
  ])("$name -> $expected", ({ busy, expected }) => {
    expect(overlapsBusyInterval(start, 30, busy)).toBe(expected);
  });
});

describe("aiInterviewStartsEpochMilliseconds", () => {
  it.each([
    { enabled: false, expected: [] },
    {
      enabled: true,
      expected: [
        "2027-01-22T00:00:00.000Z",
        "2027-01-22T00:30:00.000Z",
        "2027-01-22T01:00:00.000Z",
        "2027-01-22T01:30:00.000Z",
        "2027-01-22T02:00:00.000Z",
        "2027-01-22T02:30:00.000Z",
        "2027-01-22T03:00:00.000Z",
        "2027-01-22T03:30:00.000Z",
        "2027-01-22T04:00:00.000Z",
        "2027-01-22T04:30:00.000Z",
        "2027-01-22T05:00:00.000Z",
        "2027-01-22T05:30:00.000Z",
        "2027-01-22T06:00:00.000Z",
        "2027-01-22T06:30:00.000Z",
        "2027-01-22T07:00:00.000Z",
        "2027-01-22T07:30:00.000Z",
        "2027-01-22T08:00:00.000Z",
        "2027-01-22T08:30:00.000Z",
        "2027-01-22T09:00:00.000Z",
        "2027-01-22T09:30:00.000Z",
        "2027-01-22T10:00:00.000Z",
        "2027-01-22T10:30:00.000Z",
        "2027-01-22T11:00:00.000Z",
        "2027-01-22T11:30:00.000Z",
      ],
    },
  ])("returns the configured AI window when enabled=$enabled", ({ enabled, expected }) => {
    const starts = aiInterviewStartsEpochMilliseconds(Date.parse("2027-01-21T15:00:00.000Z"), {
      ...bookingConfig,
      aiInterviewEnabled: enabled,
      aiOpeningHourJst: 9,
      aiClosingHourJst: 21,
      aiConcurrentLimit: 3,
      firstBookableDayJst: "2027-01-22",
      lastBookableDayJst: "2027-01-22",
      interviewMinutes: 30,
      leadTimeMinutes: 0,
    });
    expect(starts.map((start) => new Date(start).toISOString())).toEqual(expected);
  });

  it("includes weekends and holidays and removes starts before the lead time", () => {
    const starts = aiInterviewStartsEpochMilliseconds(Date.parse("2027-01-22T23:15:00.000Z"), {
      ...bookingConfig,
      aiInterviewEnabled: true,
      aiOpeningHourJst: 9,
      aiClosingHourJst: 10,
      aiConcurrentLimit: 3,
      firstBookableDayJst: "2027-01-23",
      lastBookableDayJst: "2027-01-24",
      interviewMinutes: 30,
      leadTimeMinutes: 60,
    });
    expect(starts.map((start) => new Date(start).toISOString())).toEqual([
      "2027-01-23T00:30:00.000Z",
      "2027-01-24T00:00:00.000Z",
      "2027-01-24T00:30:00.000Z",
    ]);
  });

  it("includes the configured holiday instead of applying human excluded days", () => {
    const starts = aiInterviewStartsEpochMilliseconds(Date.parse("2027-02-10T15:00:00.000Z"), {
      ...bookingConfig,
      aiInterviewEnabled: true,
      aiOpeningHourJst: 9,
      aiClosingHourJst: 10,
      aiConcurrentLimit: 3,
      firstBookableDayJst: "2027-02-11",
      lastBookableDayJst: "2027-02-11",
      interviewMinutes: 30,
      leadTimeMinutes: 0,
    });
    expect(starts.map((start) => new Date(start).toISOString())).toEqual([
      "2027-02-11T00:00:00.000Z",
      "2027-02-11T00:30:00.000Z",
    ]);
  });
});
