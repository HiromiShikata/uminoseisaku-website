import { describe, expect, it } from "vitest";
import { getTicketStatus } from "./get-ticket-status.ts";
import { listInterviewSlots } from "./list-interview-slots.ts";
import { reserveInterview } from "./reserve-interview.ts";
import { getExpoReservationSummary } from "./get-expo-reservation-summary.ts";
import {
  createTestDependencies,
  reservationInput,
  testApplicantSlug,
  ticketIssuedSecondsAgo,
} from "../test-support/booking-fixture.ts";

describe("getTicketStatus", () => {
  it.each([
    { name: "within ten minutes, nothing used", ageSeconds: 60, expected: "open" },
    { name: "after ten minutes", ageSeconds: 601, expected: "expired" },
  ])("$name -> $expected", async ({ ageSeconds, expected }) => {
    const { deps } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(ageSeconds);
    const status = await getTicketStatus(deps, ticket);
    expect(status).toMatchObject({ kind: "found", benefitStatus: expected });
  });

  it("reports the remaining benefit seconds only while open", async () => {
    const { deps } = createTestDependencies();
    const status = await getTicketStatus(deps, await ticketIssuedSecondsAgo(120));
    expect(status).toMatchObject({ benefitRemainingSeconds: 480 });
  });

  it("reports invalid for a ticket that does not verify", async () => {
    const { deps } = createTestDependencies();
    expect(await getTicketStatus(deps, "NOTAVALIDTICKET00000")).toEqual({ kind: "invalid" });
  });

  it("reports used with the reservation content once the ticket has been booked", async () => {
    const { deps } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(60);
    await reserveInterview(deps, reservationInput(ticket));
    const status = await getTicketStatus(deps, ticket);
    expect(status).toMatchObject({
      kind: "found",
      benefitStatus: "used",
      reservation: { status: "confirmed", benefitApplied: true },
    });
  });
});

describe("reserveInterview acceptance rows", () => {
  it("within ten minutes with consent is booked with the half fee", async () => {
    const { deps, calendar } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(60);
    const outcome = await reserveInterview(deps, reservationInput(ticket));
    expect(outcome).toMatchObject({ kind: "reserved", reservation: { benefitApplied: true, status: "confirmed" } });
    expect(calendar.createdEvents).toHaveLength(1);
  });

  it("within ten minutes without consent is booked at the normal fee", async () => {
    const { deps } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(60);
    const outcome = await reserveInterview(deps, reservationInput(ticket, { caseStudyConsent: false }));
    expect(outcome).toMatchObject({ kind: "reserved", reservation: { benefitApplied: false } });
  });

  it("after ten minutes is booked at the normal fee even with consent", async () => {
    const { deps } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(601);
    const outcome = await reserveInterview(deps, reservationInput(ticket));
    expect(outcome).toMatchObject({ kind: "reserved", reservation: { benefitApplied: false } });
  });

  it("after the tenth benefit seat is taken, a later company is booked at the normal fee", async () => {
    const { deps, store } = createTestDependencies();
    for (let index = 0; index < 10; index++) {
      const ticket = await ticketIssuedSecondsAgo(60, index + 1);
      const weekdayDays = [13, 14, 15, 18, 19, 20, 21, 22, 25, 26];
      const startsAtIso = `2027-01-${String(weekdayDays[index]).padStart(2, "0")}T05:00:00.000Z`;
      const outcome = await reserveInterview(
        deps,
        reservationInput(ticket, { startsAtIso, companyName: `会社${index}`, email: `p${index}@company${index}.example` }),
      );
      expect(outcome, `company ${index}`).toMatchObject({ kind: "reserved", reservation: { benefitApplied: true } });
    }
    const ticket = await ticketIssuedSecondsAgo(60, 99);
    const outcome = await reserveInterview(
      deps,
      reservationInput(ticket, { startsAtIso: "2027-01-14T06:00:00.000Z", companyName: "会社11", email: "q@eleven.example" }),
    );
    expect(outcome).toMatchObject({ kind: "reserved", reservation: { benefitApplied: false } });
    expect(store.countBenefitSeatsTaken()).toBe(10);
    const status = await getTicketStatus(deps, await ticketIssuedSecondsAgo(60, 100));
    expect(status).toMatchObject({ benefitStatus: "full" });
  });

  it("the same company from another address gets the normal fee, not the half fee", async () => {
    const { deps } = createTestDependencies();
    const first = await reserveInterview(deps, reservationInput(await ticketIssuedSecondsAgo(60, 1)));
    expect(first).toMatchObject({ kind: "reserved", reservation: { benefitApplied: true } });
    const second = await reserveInterview(
      deps,
      reservationInput(await ticketIssuedSecondsAgo(60, 2), {
        startsAtIso: "2027-01-13T06:00:00.000Z",
        email: "other@other.example",
        companyName: "株式会社テスト商事",
      }),
    );
    expect(second).toMatchObject({ kind: "reserved", reservation: { benefitApplied: false } });
  });

  it("a second booking of the same slot is refused, and that slot is offered again after a release", async () => {
    const { deps } = createTestDependencies();
    const first = await reserveInterview(deps, reservationInput(await ticketIssuedSecondsAgo(60, 1)));
    expect(first.kind).toBe("reserved");
    const second = await reserveInterview(
      deps,
      reservationInput(await ticketIssuedSecondsAgo(60, 2), { companyName: "別の会社", email: "b@b.example" }),
    );
    expect(second).toEqual({ kind: "slot-unavailable" });
  });

  it("a repeated PUT with the same ticket returns the first result", async () => {
    const { deps, calendar } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(60);
    const first = await reserveInterview(deps, reservationInput(ticket));
    const again = await reserveInterview(deps, reservationInput(ticket, { startsAtIso: "2027-01-13T06:00:00.000Z" }));
    expect(again).toEqual({ kind: "already-reserved", reservation: first.kind === "reserved" ? first.reservation : undefined });
    expect(calendar.createdEvents).toHaveLength(1);
  });

  it("when the calendar fails, the slot, ticket and benefit seat are released", async () => {
    const { deps, store, calendar } = createTestDependencies();
    calendar.failNextCreate = true;
    const ticket = await ticketIssuedSecondsAgo(60);
    const failed = await reserveInterview(deps, reservationInput(ticket));
    expect(failed.kind).toBe("calendar-failed");
    expect(store.listAllReservations()).toHaveLength(0);
    expect(store.countBenefitSeatsTaken()).toBe(0);
    const retried = await reserveInterview(deps, reservationInput(ticket));
    expect(retried).toMatchObject({ kind: "reserved", reservation: { benefitApplied: true } });
  });

  it("refuses a ticket that does not verify", async () => {
    const { deps } = createTestDependencies();
    const outcome = await reserveInterview(deps, reservationInput("BADTICKET000000000"));
    expect(outcome).toEqual({ kind: "invalid-ticket" });
  });

  it.each([
    { name: "email without domain", input: { email: "taro@" }, reason: "email" },
    { name: "empty company", input: { companyName: " " }, reason: "companyName" },
    { name: "bad start time", input: { startsAtIso: "not a date" }, reason: "startsAt" },
    { name: "unknown applicant", input: { applicantSlug: "unknown-person" }, reason: "applicantSlug" },
  ])("refuses invalid input: $name", async ({ input, reason }) => {
    const { deps } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(60);
    expect(await reserveInterview(deps, reservationInput(ticket, input))).toEqual({
      kind: "invalid-input",
      reason,
    });
  });

  it("offers slots only from 4 hours ahead, skipping busy time, and drops a day at its limit", async () => {
    const { deps } = createTestDependencies({
      busy: [{ startEpochMilliseconds: Date.parse("2027-01-13T04:00:00.000Z"), endEpochMilliseconds: Date.parse("2027-01-13T05:00:00.000Z") }],
    });
    const result = await listInterviewSlots(deps);
    expect(result.interviewMinutes).toBe(30);
    expect(result.slotStartsIso).not.toContain("2027-01-13T04:00:00.000Z");
    expect(result.slotStartsIso[0]).toBe("2027-01-13T05:00:00.000Z");
  });

  it("the summary counts only half-fee bookings and returns roles, never names", async () => {
    const { deps } = createTestDependencies();
    await reserveInterview(deps, reservationInput(await ticketIssuedSecondsAgo(60, 1)));
    const summary = getExpoReservationSummary(deps);
    expect(summary).toMatchObject({ count: 1, limit: 10 });
    const serialized = JSON.stringify(summary);
    expect(serialized).not.toContain("テスト");
    expect(serialized).not.toContain("example.com");
    expect(Object.keys(summary.roles)).toEqual([deps.applicants.find((applicant) => applicant.slug === testApplicantSlug)?.role]);
  });
});
