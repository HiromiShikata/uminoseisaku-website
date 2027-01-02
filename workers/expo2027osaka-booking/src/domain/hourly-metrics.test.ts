import { describe, expect, it } from "vitest";
import { buildHourlyMetrics, hourIsoOf, type HourlyMetricRow } from "./hourly-metrics.ts";

describe("hourIsoOf truncates a time to the start of its UTC hour", () => {
  it.each([
    { name: "last millisecond of an hour", epoch: Date.parse("2027-01-13T10:59:59.999Z"), expected: "2027-01-13T10:00:00.000Z" },
    { name: "first millisecond of an hour", epoch: Date.parse("2027-01-13T11:00:00.000Z"), expected: "2027-01-13T11:00:00.000Z" },
    { name: "midnight boundary", epoch: Date.parse("2027-01-14T00:30:00.000Z"), expected: "2027-01-14T00:00:00.000Z" },
  ])("$name", ({ epoch, expected }) => {
    expect(hourIsoOf(epoch)).toBe(expected);
  });
});

describe("buildHourlyMetrics counts printed, QR-opened and reserved tickets per hour", () => {
  const hourTen = "2027-01-13T10:00:00.000Z";
  const hourEleven = "2027-01-13T11:00:00.000Z";
  const emptyRow = (hourIso: string): HourlyMetricRow => ({
    hourIso,
    printed: 0,
    qrOpened: 0,
    reservedBenefit: 0,
    reservedRegular: 0,
  });
  it.each([
    {
      name: "no events and no reservations give no rows",
      input: { eventCounts: [], reservations: [] },
      expected: [],
    },
    {
      name: "event counts are placed in their hour and kind",
      input: {
        eventCounts: [
          { hourIso: hourTen, kind: "printed" as const, count: 3 },
          { hourIso: hourTen, kind: "qr-opened" as const, count: 5 },
          { hourIso: hourEleven, kind: "printed" as const, count: 1 },
        ],
        reservations: [],
      },
      expected: [
        { ...emptyRow(hourTen), printed: 3, qrOpened: 5 },
        { ...emptyRow(hourEleven), printed: 1 },
      ],
    },
    {
      name: "benefit and regular reservations are split by their reserved hour",
      input: {
        eventCounts: [],
        reservations: [
          { reservedAtIso: "2027-01-13T10:20:00.000Z", benefitApplied: true },
          { reservedAtIso: "2027-01-13T10:59:00.000Z", benefitApplied: false },
          { reservedAtIso: "2027-01-13T11:01:00.000Z", benefitApplied: false },
        ],
      },
      expected: [
        { ...emptyRow(hourTen), reservedBenefit: 1, reservedRegular: 1 },
        { ...emptyRow(hourEleven), reservedRegular: 1 },
      ],
    },
    {
      name: "rows are sorted by hour even when the input is not",
      input: {
        eventCounts: [
          { hourIso: hourEleven, kind: "printed" as const, count: 1 },
          { hourIso: hourTen, kind: "printed" as const, count: 2 },
        ],
        reservations: [],
      },
      expected: [
        { ...emptyRow(hourTen), printed: 2 },
        { ...emptyRow(hourEleven), printed: 1 },
      ],
    },
  ])("$name", ({ input, expected }) => {
    expect(buildHourlyMetrics(input)).toEqual(expected);
  });
});
