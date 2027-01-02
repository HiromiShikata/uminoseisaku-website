import { describe, expect, it } from "vitest";
import { hourIsoOf } from "../domain/hourly-metrics.ts";
import { createTestDependencies, fixedNowEpochMilliseconds, reservationInput } from "../test-support/booking-fixture.ts";
import { getExitStaffScreen } from "./get-exit-staff-screen.ts";

const currentHour = hourIsoOf(fixedNowEpochMilliseconds);
const previousHour = hourIsoOf(fixedNowEpochMilliseconds - 3_600_000);

const confirmReservationAt = (deps: ReturnType<typeof createTestDependencies>["deps"], ticketCode: string, reservedAtIso: string, benefitApplied: boolean) => {
  deps.store.insertPendingReservation({
    reservation: {
      ...reservationInput(ticketCode),
      jstDate: "2027-01-13",
      startsAtIso: reservedAtIso,
      reservedAtIso,
      benefitApplied,
      status: "pending",
      calendarEventId: null,
      meetUrl: null,
    },
    benefitKeyHashes: [],
    limits: { dailyLimit: 100, benefitLimit: 100 },
  });
  deps.store.confirmReservation({ ticketCode, calendarEventId: `event-${ticketCode}`, meetUrl: null });
};

describe("getExitStaffScreen", () => {
  it("returns current-hour printed, QR-opened and reserved counts", async () => {
    const { deps, store } = createTestDependencies();
    store.recordTicketHourlyEvent({ hourIso: currentHour, kind: "printed", ticketCode: "ticket-printed" });
    store.recordTicketHourlyEvent({ hourIso: currentHour, kind: "qr-opened", ticketCode: "ticket-qr" });
    confirmReservationAt(deps, "ticket-benefit", "2027-01-13T00:10:00.000Z", true);
    confirmReservationAt(deps, "ticket-regular", "2027-01-13T00:20:00.000Z", false);

    await expect(getExitStaffScreen(deps, { nowEpochMilliseconds: fixedNowEpochMilliseconds })).resolves.toEqual({
      generatedAtIso: "2027-01-13T00:00:00.000Z",
      hours: {
        current: { hourIso: currentHour, printed: 1, qrOpened: 1, reserved: 2 },
        previous: { hourIso: previousHour, printed: 0, qrOpened: 0, reserved: 0 },
      },
      printerResponding: false,
      printerLastStatusCode: null,
      exitStaffMessage: "",
    });
  });

  it("returns previous-hour counts and zero-fills missing hours", async () => {
    const { deps, store } = createTestDependencies();
    store.recordTicketHourlyEvent({ hourIso: previousHour, kind: "printed", ticketCode: "ticket-previous" });

    const screen = await getExitStaffScreen(deps, { nowEpochMilliseconds: fixedNowEpochMilliseconds });

    expect(screen.hours).toEqual({
      current: { hourIso: currentHour, printed: 0, qrOpened: 0, reserved: 0 },
      previous: { hourIso: previousHour, printed: 1, qrOpened: 0, reserved: 0 },
    });
  });

  it.each([
    { name: "no poll", ageMilliseconds: null, expected: false },
    { name: "older than thirty seconds", ageMilliseconds: 30_001, expected: false },
    { name: "exactly thirty seconds old", ageMilliseconds: 30_000, expected: true },
    { name: "recent poll", ageMilliseconds: 29_999, expected: true },
  ])("sets printerResponding for $name", async ({ ageMilliseconds, expected }) => {
    const { deps, store } = createTestDependencies();
    if (ageMilliseconds !== null) {
      store.recordPrinterPoll({
        printerLastPollEpochMilliseconds: fixedNowEpochMilliseconds - ageMilliseconds,
        printerLastStatusCode: "200 OK",
      });
    }

    const screen = await getExitStaffScreen(deps, { nowEpochMilliseconds: fixedNowEpochMilliseconds });

    expect(screen.printerResponding).toBe(expected);
    expect(screen.printerLastStatusCode).toBe(ageMilliseconds === null ? null : "200 OK");
  });
});
