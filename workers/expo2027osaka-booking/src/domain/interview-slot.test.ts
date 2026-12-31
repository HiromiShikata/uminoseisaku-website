import { describe, expect, it } from "vitest";
import {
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
