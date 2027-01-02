import { describe, expect, it } from "vitest";
import { listInterviewSlots } from "./list-interview-slots.ts";
import { reserveInterview } from "./reserve-interview.ts";
import {
  createTestDependencies,
  fixedNowEpochMilliseconds,
  reservationInput,
  testApplicantSlug,
  ticketIssuedSecondsAgo,
} from "../test-support/booking-fixture.ts";
import type { ExpoReservationStore } from "./ports.ts";
import { bookingConfig } from "../app/booking-dependencies-from-env.ts";

const japanOffsetMilliseconds = 9 * 60 * 60 * 1000;
const millisecondsPerDay = 24 * 60 * 60 * 1000;
const beforeBookableWindowEpochMilliseconds = Date.parse("2026-12-30T15:00:00.000Z");

const japanDayKeyOf = (epochMilliseconds: number): string =>
  new Date(epochMilliseconds + japanOffsetMilliseconds).toISOString().slice(0, 10);

const bookableDayKeys = (): string[] => {
  const keys: string[] = [];
  for (
    let midnight = Date.parse("2027-01-22T00:00:00.000Z");
    midnight <= Date.parse("2027-03-05T00:00:00.000Z");
    midnight += millisecondsPerDay
  ) {
    const weekday = new Date(midnight).getUTCDay();
    const key = new Date(midnight).toISOString().slice(0, 10);
    if (weekday !== 0 && weekday !== 6 && key !== "2027-02-11" && key !== "2027-02-23") keys.push(key);
  }
  return keys;
};

const offeredSlotDayKeys = async (
  deps: Parameters<typeof listInterviewSlots>[0],
): Promise<string[]> => {
  const { slotStartsIso } = await listInterviewSlots(deps);
  return slotStartsIso.map((startIso) => japanDayKeyOf(Date.parse(startIso)));
};

const insertPendingReservation = (
  store: ExpoReservationStore,
  input: {
    ticketCode: string;
    startsAtIso: string;
    ageSeconds: number;
    benefitApplied: boolean;
    benefitKeyHashes: string[];
  },
) =>
  store.insertPendingReservation({
    reservation: {
      ticketCode: input.ticketCode,
      applicantSlug: testApplicantSlug,
      startsAtIso: input.startsAtIso,
      jstDate: japanDayKeyOf(Date.parse(input.startsAtIso)),
      reservedAtIso: new Date(fixedNowEpochMilliseconds - input.ageSeconds * 1000).toISOString(),
      caseStudyConsent: input.benefitApplied,
      benefitApplied: input.benefitApplied,
      status: "pending",
      calendarEventId: null,
      meetUrl: null,
    },
    benefitKeyHashes: input.benefitKeyHashes,
    limits: { dailyLimit: 3, benefitLimit: 10 },
  });

describe("listInterviewSlots offers only bookable days", () => {
  it.each([
    { dayKey: "2027-01-21", offered: false },
    { dayKey: "2027-01-22", offered: true },
    { dayKey: "2027-01-23", offered: false },
    { dayKey: "2027-01-24", offered: false },
    { dayKey: "2027-01-25", offered: true },
    { dayKey: "2027-02-10", offered: true },
    { dayKey: "2027-02-11", offered: false },
    { dayKey: "2027-02-12", offered: true },
    { dayKey: "2027-02-19", offered: true },
    { dayKey: "2027-02-20", offered: false },
    { dayKey: "2027-02-22", offered: true },
    { dayKey: "2027-02-23", offered: false },
    { dayKey: "2027-02-24", offered: true },
    { dayKey: "2027-03-05", offered: true },
    { dayKey: "2027-03-06", offered: false },
    { dayKey: "2027-03-08", offered: false },
  ])("$dayKey offered: $offered", async ({ dayKey, offered }) => {
    const { deps } = createTestDependencies({ config: bookingConfig, nowEpochMilliseconds: beforeBookableWindowEpochMilliseconds });
    expect((await offeredSlotDayKeys(deps)).includes(dayKey)).toBe(offered);
  });

  it("every offered slot falls on a bookable day when the clock is before the window", async () => {
    const { deps } = createTestDependencies({ config: bookingConfig, nowEpochMilliseconds: beforeBookableWindowEpochMilliseconds });
    const dayKeys = await offeredSlotDayKeys(deps);
    expect(dayKeys.length).toBeGreaterThan(0);
    for (const dayKey of dayKeys) {
      expect(bookableDayKeys()).toContain(dayKey);
    }
  });

  it("the first offered slot is at 10:00 Japan time on the first bookable day", async () => {
    const { deps } = createTestDependencies({ config: bookingConfig, nowEpochMilliseconds: beforeBookableWindowEpochMilliseconds });
    const { slotStartsIso } = await listInterviewSlots(deps);
    expect(slotStartsIso[0]).toBe("2027-01-22T01:00:00.000Z");
  });

  it("offers nothing when the clock is after the last bookable day", async () => {
    const { deps } = createTestDependencies({ config: bookingConfig, nowEpochMilliseconds: Date.parse("2027-03-05T15:00:00.000Z") });
    expect(await listInterviewSlots(deps)).toMatchObject({ slotStartsIso: [] });
  });
});

describe("listInterviewSlots asks the calendar for busy time over the bookable window", () => {
  it("queries from the first bookable day's Japan midnight to the end of the last bookable day", async () => {
    const { deps, calendar } = createTestDependencies({ config: bookingConfig, nowEpochMilliseconds: beforeBookableWindowEpochMilliseconds });
    await listInterviewSlots(deps);
    expect(calendar.busyQueries).toEqual([
      {
        fromEpochMilliseconds: Date.parse("2027-01-21T15:00:00.000Z"),
        toEpochMilliseconds: Date.parse("2027-03-05T15:00:00.000Z"),
      },
    ]);
  });
});

describe("listInterviewSlots keeps the minimum notice, opening hours and half-hour grid", () => {
  it("offers no slot earlier than four hours from now", async () => {
    const { deps } = createTestDependencies({ config: bookingConfig, nowEpochMilliseconds: Date.parse("2027-01-22T01:00:00.000Z") });
    const { slotStartsIso } = await listInterviewSlots(deps);
    expect(slotStartsIso[0]).toBe("2027-01-22T05:00:00.000Z");
  });

  it.each([
    { name: "09:30 Japan time is before opening", startIso: "2027-01-22T00:30:00.000Z", offered: false },
    { name: "10:00 Japan time is the opening slot", startIso: "2027-01-22T01:00:00.000Z", offered: true },
    { name: "10:15 Japan time is off the half-hour grid", startIso: "2027-01-22T01:15:00.000Z", offered: false },
    { name: "18:30 Japan time is the last slot", startIso: "2027-01-22T09:30:00.000Z", offered: true },
    { name: "19:00 Japan time is after closing", startIso: "2027-01-22T10:00:00.000Z", offered: false },
  ])("$name", async ({ startIso, offered }) => {
    const { deps } = createTestDependencies({ config: bookingConfig, nowEpochMilliseconds: beforeBookableWindowEpochMilliseconds });
    const { slotStartsIso } = await listInterviewSlots(deps);
    expect(slotStartsIso.includes(startIso)).toBe(offered);
  });

  it("stops offering a day once three reservations are made on it", async () => {
    const { deps } = createTestDependencies({ config: bookingConfig });
    const startsAtIsos = ["2027-01-25T01:00:00.000Z", "2027-01-25T01:30:00.000Z", "2027-01-25T02:00:00.000Z"];
    for (const [index, startsAtIso] of startsAtIsos.entries()) {
      const ticket = await ticketIssuedSecondsAgo(60, index + 1);
      const outcome = await reserveInterview(
        deps,
        reservationInput(ticket, { startsAtIso, companyName: `会社${index}`, email: `p${index}@company${index}.example` }),
      );
      expect(outcome).toMatchObject({ kind: "reserved" });
    }
    const dayKeys = await offeredSlotDayKeys(deps);
    expect(dayKeys).not.toContain("2027-01-25");
    expect(dayKeys).toContain("2027-01-26");
  });

  it.each([
    {
      name: "a busy interval covering the 10:00 slot removes it",
      busyStartIso: "2027-01-22T01:00:00.000Z",
      busyEndIso: "2027-01-22T02:00:00.000Z",
      slotIso: "2027-01-22T01:00:00.000Z",
      offered: false,
    },
    {
      name: "a busy interval covering the second half of the 10:00 slot removes it",
      busyStartIso: "2027-01-22T01:15:00.000Z",
      busyEndIso: "2027-01-22T01:45:00.000Z",
      slotIso: "2027-01-22T01:00:00.000Z",
      offered: false,
    },
    {
      name: "a busy interval ending when the slot starts keeps it",
      busyStartIso: "2027-01-22T00:00:00.000Z",
      busyEndIso: "2027-01-22T01:00:00.000Z",
      slotIso: "2027-01-22T01:00:00.000Z",
      offered: true,
    },
  ])("$name", async ({ busyStartIso, busyEndIso, slotIso, offered }) => {
    const { deps } = createTestDependencies({
      config: bookingConfig,
      nowEpochMilliseconds: beforeBookableWindowEpochMilliseconds,
      busy: [{ startEpochMilliseconds: Date.parse(busyStartIso), endEpochMilliseconds: Date.parse(busyEndIso) }],
    });
    const { slotStartsIso } = await listInterviewSlots(deps);
    expect(slotStartsIso.includes(slotIso)).toBe(offered);
  });
});

describe("listInterviewSlots ignores a pending reservation older than 120 seconds", () => {
  it.each([
    { ageSeconds: 119, offered: false },
    { ageSeconds: 121, offered: true },
  ])("a pending reservation aged $ageSeconds seconds: slot offered is $offered", async ({ ageSeconds, offered }) => {
    const { deps, store } = createTestDependencies({ config: bookingConfig });
    insertPendingReservation(store, {
      ticketCode: "STALE-PENDING-TICKET-01",
      startsAtIso: "2027-01-25T01:00:00.000Z",
      ageSeconds,
      benefitApplied: false,
      benefitKeyHashes: [],
    });
    const { slotStartsIso } = await listInterviewSlots(deps);
    expect(slotStartsIso.includes("2027-01-25T01:00:00.000Z")).toBe(offered);
  });
});

describe("listInterviewSlots at the start of the booking period with an empty calendar", () => {
  it("offers every bookable day of the booking period with an empty calendar", async () => {
    const { deps } = createTestDependencies({
      config: bookingConfig,
      nowEpochMilliseconds: Date.parse("2026-12-30T00:00:00+09:00"),
    });
    expect(new Set(await offeredSlotDayKeys(deps)).size).toBe(29);
  });
  it("offers the first five bookable days from 2027-01-22 under the default booking configuration", async () => {
    const { deps } = createTestDependencies({
      config: bookingConfig,
      nowEpochMilliseconds: Date.parse("2026-12-30T00:00:00+09:00"),
    });
    const firstFiveDayKeys = [...new Set(await offeredSlotDayKeys(deps))].sort().slice(0, 5);
    expect(firstFiveDayKeys).toEqual([
      "2027-01-22",
      "2027-01-25",
      "2027-01-26",
      "2027-01-27",
      "2027-01-28",
    ]);
  });
});
