import { describe, expect, it } from "vitest";
import { reserveInterview } from "./reserve-interview.ts";
import { getTicketStatus } from "./get-ticket-status.ts";
import { InterviewCalendarAuthError } from "./ports.ts";
import { bookingConfig } from "../app/booking-dependencies-from-env.ts";
import type { ExpoReservationStore } from "./ports.ts";
import { GoogleOAuthTokenError } from "../adapter/google-calendar/access-token-provider.ts";
import type { InterviewKind } from "../domain/interview-reservation.ts";
import {
  createTestDependencies,
  fixedNowEpochMilliseconds,
  reservationInput,
  testApplicantSlug,
  ticketIssuedSecondsAgo,
} from "../test-support/booking-fixture.ts";

const japanOffsetMilliseconds = 9 * 60 * 60 * 1000;

const japanDayKeyOf = (epochMilliseconds: number): string =>
  new Date(epochMilliseconds + japanOffsetMilliseconds).toISOString().slice(0, 10);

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
      interviewKind: "human",
      jstDate: japanDayKeyOf(Date.parse(input.startsAtIso)),
      reservedAtIso: new Date(fixedNowEpochMilliseconds - input.ageSeconds * 1000).toISOString(),
      caseStudyConsent: input.benefitApplied,
      benefitApplied: input.benefitApplied,
      status: "pending",
      calendarEventId: null,
      meetUrl: null,
    },
    benefitKeyHashes: input.benefitKeyHashes,
    limits: { dailyLimit: 3, benefitLimit: 10, aiConcurrentLimit: 3 },
  });

const benefitDayStarts = [
  "2027-01-22",
  "2027-01-25",
  "2027-01-26",
  "2027-01-27",
  "2027-01-28",
  "2027-01-29",
  "2027-02-01",
  "2027-02-02",
  "2027-02-03",
  "2027-02-04",
].map((dayKey) => `${dayKey}T01:00:00.000Z`);

describe("reserveInterview returns the e-mail address it invited", () => {
  it("a successful reservation carries the e-mail given in the input", async () => {
    const { deps } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(60);
    const outcome = await reserveInterview(deps, reservationInput(ticket, { email: "invitee@example.org" }));
    expect(outcome).toMatchObject({ kind: "reserved", invitedEmail: "invitee@example.org" });
  });
});

describe("reserveInterview daily limit race", () => {
  it("returns daily-limit-reached when insertion loses the daily limit race", async () => {
    const { deps, store } = createTestDependencies();
    deps.store = {
      ...store,
      insertPendingReservation: () => ({ kind: "daily-limit-reached" }),
    };
    const ticket = await ticketIssuedSecondsAgo(60);

    const outcome = await reserveInterview(deps, reservationInput(ticket));

    expect(outcome).toEqual({ kind: "daily-limit-reached" });
  });
});

describe("reserveInterview calendar event descriptions", () => {
  it.each([
    {
      caseStudyConsent: true,
      expectedDescription: [
        "ご予約ありがとうございます。",
        "開始時刻に、この予定の Google Meet のリンクからお入りください。",
        "30分、オンラインで、当社の担当がお話しします。",
        "最初の3か月は、月額が半額になります。",
        "日時を変えたいときは、この招待のメールにご返信ください。",
        "",
        "海野制作株式会社",
      ].join("\n"),
    },
    {
      caseStudyConsent: false,
      expectedDescription: [
        "ご予約ありがとうございます。",
        "開始時刻に、この予定の Google Meet のリンクからお入りください。",
        "30分、オンラインで、当社の担当がお話しします。",
        "日時を変えたいときは、この招待のメールにご返信ください。",
        "",
        "海野制作株式会社",
      ].join("\n"),
    },
  ])("creates the approved description for consent=$caseStudyConsent", async ({ caseStudyConsent, expectedDescription }) => {
    const { deps, calendar } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(60);

    await reserveInterview(deps, reservationInput(ticket, { caseStudyConsent, companyName: "海野制作株式会社" }));

    expect(calendar.createdEvents[0]?.description).toBe(expectedDescription);
  });
});

describe("reserveInterview calendar authentication failures", () => {
  it("returns the token failure code and releases the reservation state", async () => {
    const { deps, store, calendar } = createTestDependencies();
    calendar.createInterviewEvent = async () => {
      throw new GoogleOAuthTokenError("invalid_grant");
    };
    const ticket = await ticketIssuedSecondsAgo(60);

    const outcome = await reserveInterview(deps, reservationInput(ticket));

    expect(outcome).toEqual({ kind: "calendar-auth-failed", code: "invalid_grant" });
    expect(store.listAllReservations()).toHaveLength(0);
    expect(store.countBenefitSeatsTaken()).toBe(0);
  });

  it("returns the calendar port authentication code and releases the reservation state", async () => {
    const { deps, store, calendar } = createTestDependencies();
    calendar.createInterviewEvent = async () => {
      throw new InterviewCalendarAuthError("calendar_auth");
    };
    const ticket = await ticketIssuedSecondsAgo(60);

    const outcome = await reserveInterview(deps, reservationInput(ticket));

    expect(outcome).toEqual({ kind: "calendar-auth-failed", code: "calendar_auth" });
    expect(store.listAllReservations()).toHaveLength(0);
    expect(store.countBenefitSeatsTaken()).toBe(0);
  });
});

describe("reserveInterview allows one interview per Japan day", () => {
  it("refuses a second slot on the same day and still reserves a slot on the next day", async () => {
    const { deps } = createTestDependencies({ config: bookingConfig });
    const firstTicket = await ticketIssuedSecondsAgo(60, 1);
    const first = await reserveInterview(deps, reservationInput(firstTicket, { startsAtIso: "2027-01-25T01:00:00.000Z" }));
    expect(first).toMatchObject({ kind: "reserved" });

    const secondTicket = await ticketIssuedSecondsAgo(60, 2);
    const second = await reserveInterview(deps, reservationInput(secondTicket, { startsAtIso: "2027-01-25T03:00:00.000Z" }));
    expect(second).toEqual({ kind: "slot-unavailable" });

    const nextDayTicket = await ticketIssuedSecondsAgo(60, 3);
    const nextDay = await reserveInterview(deps, reservationInput(nextDayTicket, { startsAtIso: "2027-01-26T01:00:00.000Z" }));
    expect(nextDay).toMatchObject({ kind: "reserved" });
  });

  it("the store refuses a second pending reservation on the same day when the daily limit is one", () => {
    const { store } = createTestDependencies();
    const pendingOn = (ticketCode: string, startsAtIso: string) => ({
      ticketCode,
      applicantSlug: testApplicantSlug,
      startsAtIso,
      jstDate: "2027-01-25",
      reservedAtIso: new Date(fixedNowEpochMilliseconds).toISOString(),
      caseStudyConsent: false,
      benefitApplied: false,
      status: "pending" as const,
      calendarEventId: null,
      meetUrl: null,
    });
    const limits = { dailyLimit: 1, benefitLimit: 10, aiConcurrentLimit: 3 };
    expect(
      store.insertPendingReservation({ reservation: pendingOn("LIMIT-TICKET-01", "2027-01-25T01:00:00.000Z"), benefitKeyHashes: [], limits }),
    ).toMatchObject({ kind: "inserted" });
    expect(
      store.insertPendingReservation({ reservation: pendingOn("LIMIT-TICKET-02", "2027-01-25T03:00:00.000Z"), benefitKeyHashes: [], limits }),
    ).toEqual({ kind: "daily-limit-reached" });
  });
});

describe("a pending reservation older than 120 seconds does not count toward the daily limit", () => {
  it.each([
    { ageSeconds: 119, reserved: false },
    { ageSeconds: 121, reserved: true },
  ])("three pending reservations aged $ageSeconds seconds: a new one reserved is $reserved", async ({ ageSeconds, reserved }) => {
    const { deps, store } = createTestDependencies();
    for (const [index, startsAtIso] of ["2027-01-25T01:00:00.000Z", "2027-01-25T01:30:00.000Z", "2027-01-25T02:00:00.000Z"].entries()) {
      insertPendingReservation(store, {
        ticketCode: `PENDING-TICKET-0${index + 1}`,
        startsAtIso,
        ageSeconds,
        benefitApplied: false,
        benefitKeyHashes: [],
      });
    }
    const ticket = await ticketIssuedSecondsAgo(60, 40);
    const outcome = await reserveInterview(deps, reservationInput(ticket, { startsAtIso: "2027-01-25T03:00:00.000Z" }));
    expect(outcome.kind === "reserved").toBe(reserved);
  });
});

describe("a pending reservation older than 120 seconds does not hold a benefit seat", () => {
  it.each([
    { ageSeconds: 119, benefitApplied: false },
    { ageSeconds: 121, benefitApplied: true },
  ])("ten pending benefit reservations aged $ageSeconds seconds: the next company gets the benefit $benefitApplied", async ({ ageSeconds, benefitApplied }) => {
    const { deps, store } = createTestDependencies();
    for (const [index, startsAtIso] of benefitDayStarts.entries()) {
      insertPendingReservation(store, {
        ticketCode: `PENDING-BENEFIT-${index + 1}`,
        startsAtIso,
        ageSeconds,
        benefitApplied: true,
        benefitKeyHashes: [`pending-benefit-key-${index + 1}`],
      });
    }
    const ticket = await ticketIssuedSecondsAgo(60, 99);
    const outcome = await reserveInterview(deps, reservationInput(ticket, { startsAtIso: "2027-02-05T01:00:00.000Z" }));
    expect(outcome).toMatchObject({ kind: "reserved", reservation: { benefitApplied } });
  });
});

describe("a pending reservation older than 120 seconds does not block its ticket", () => {
  it("the ticket reserves a later slot and ends confirmed", async () => {
    const { deps, store } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(60, 5);
    insertPendingReservation(store, {
      ticketCode: ticket,
      startsAtIso: "2027-01-25T01:00:00.000Z",
      ageSeconds: 121,
      benefitApplied: false,
      benefitKeyHashes: [],
    });
    const outcome = await reserveInterview(deps, reservationInput(ticket, { startsAtIso: "2027-01-26T01:00:00.000Z" }));
    expect(outcome).toMatchObject({ kind: "reserved", reservation: { status: "confirmed" } });
    expect(await getTicketStatus(deps, ticket)).toMatchObject({
      kind: "found",
      reservation: { status: "confirmed", startsAtIso: "2027-01-26T01:00:00.000Z" },
    });
  });

  it("the ticket status does not report a stale pending reservation", async () => {
    const { deps, store } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(60, 6);
    insertPendingReservation(store, {
      ticketCode: ticket,
      startsAtIso: "2027-01-25T01:00:00.000Z",
      ageSeconds: 121,
      benefitApplied: false,
      benefitKeyHashes: [],
    });
    const status = await getTicketStatus(deps, ticket);
    expect(status).toMatchObject({ kind: "found", benefitStatus: "open" });
    expect(status).not.toMatchObject({ reservation: { status: "pending" } });
  });

  it("another ticket can reserve the slot a stale pending reservation held", async () => {
    const { deps, store } = createTestDependencies();
    insertPendingReservation(store, {
      ticketCode: "PENDING-TICKET-HOLDING-SLOT",
      startsAtIso: "2027-01-25T01:00:00.000Z",
      ageSeconds: 121,
      benefitApplied: false,
      benefitKeyHashes: [],
    });
    const ticket = await ticketIssuedSecondsAgo(60, 7);
    const outcome = await reserveInterview(deps, reservationInput(ticket, { startsAtIso: "2027-01-25T01:00:00.000Z" }));
    expect(outcome).toMatchObject({ kind: "reserved" });
  });
});

describe("reserveInterview AI interview reservations", () => {
  const aiConfig = {
    ...bookingConfig,
    aiInterviewEnabled: true,
    aiOpeningHourJst: 9,
    aiClosingHourJst: 21,
    aiConcurrentLimit: 3,
  };

  it("rejects an AI interview when the feature is disabled", async () => {
    const { deps } = createTestDependencies({ config: { ...bookingConfig, aiInterviewEnabled: false } });
    const ticket = await ticketIssuedSecondsAgo(60);
    const outcome = await reserveInterview(deps, reservationInput(ticket, { interviewKind: "ai" }));
    expect(outcome).toEqual({ kind: "invalid-input", reason: "interviewKind" });
  });

  it("requires an AI start from the AI slot list", async () => {
    const { deps } = createTestDependencies({ config: aiConfig });
    const ticket = await ticketIssuedSecondsAgo(60);
    const outcome = await reserveInterview(
      deps,
      reservationInput(ticket, { interviewKind: "ai", startsAtIso: "2027-01-22T00:15:00.000Z" }),
    );
    expect(outcome).toEqual({ kind: "slot-unavailable" });
  });

  it("allows three AI reservations at one start and rejects the fourth", async () => {
    const { deps } = createTestDependencies({ config: aiConfig });
    const interviewKinds: InterviewKind[] = ["ai", "ai", "ai", "ai"];
    const outcomes = [];
    for (const [index, interviewKind] of interviewKinds.entries()) {
      const serial = index + 1;
      const ticket = await ticketIssuedSecondsAgo(60, serial);
      outcomes.push(await reserveInterview(deps, reservationInput(ticket, { interviewKind })));
    }
    expect(outcomes.slice(0, 3).every((outcome) => outcome.kind === "reserved")).toBe(true);
    expect(outcomes[3]).toEqual({ kind: "slot-unavailable" });
  });

  it("stores the selected AI kind and sends the AI invitation without a Meet link", async () => {
    const { deps, calendar } = createTestDependencies({ config: aiConfig });
    const ticket = await ticketIssuedSecondsAgo(60);
    const outcome = await reserveInterview(
      deps,
      reservationInput(ticket, { interviewKind: "ai", caseStudyConsent: true, email: "visitor@example.com" }),
    );
    expect(outcome).toMatchObject({
      kind: "reserved",
      reservation: { interviewKind: "ai", meetUrl: null },
    });
    expect(calendar.createdEvents[0]).toMatchObject({
      interviewKind: "ai",
      attendeeEmails: ["visitor@example.com"],
      meetUrl: null,
      description: [
        "ご予約ありがとうございます。",
        "30分、パソコンかスマートフォンのブラウザで、選んだAI社員と声で話します。",
        "面接のページのURLは、前日までにこの予定に書き足します。",
        "最初の3か月は、月額が半額になります。",
        "人と話したいときは、この招待のメールにご返信ください。",
        "",
        "海野制作株式会社",
      ].join("\n"),
    });
  });
});
