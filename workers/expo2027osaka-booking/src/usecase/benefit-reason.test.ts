import { describe, expect, it } from "vitest";
import { reserveInterview } from "./reserve-interview.ts";
import { bookingConfig } from "../app/booking-dependencies-from-env.ts";
import {
  createTestDependencies,
  fixedNowEpochMilliseconds,
  reservationInput,
  ticketIssuedSecondsAgo,
} from "../test-support/booking-fixture.ts";

const oneBenefitSeatConfig = {
  ...bookingConfig,
  dailyLimit: 3,
  firstBookableDayJst: "2027-01-13",
  lastBookableDayJst: "2027-03-31",
  excludedDaysJst: [],
  benefitLimit: 1,
};

describe("reserveInterview states why the benefit was not applied", () => {
  it("a reservation that received the benefit has benefitReason null", async () => {
    const { deps } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(60);
    const outcome = await reserveInterview(deps, reservationInput(ticket));
    expect(outcome).toMatchObject({
      kind: "reserved",
      reservation: { benefitApplied: true },
      benefitReason: null,
    });
  });

  it("without case-study consent the benefit reason is no-consent", async () => {
    const { deps } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(60);
    const outcome = await reserveInterview(deps, reservationInput(ticket, { caseStudyConsent: false }));
    expect(outcome).toMatchObject({
      kind: "reserved",
      reservation: { benefitApplied: false },
      benefitReason: "no-consent",
    });
  });

  it("with consent after the benefit window the benefit reason is window-expired", async () => {
    const { deps } = createTestDependencies({
      nowEpochMilliseconds: fixedNowEpochMilliseconds + (bookingConfig.benefitWindowSeconds + 1) * 1000,
    });
    const ticket = await ticketIssuedSecondsAgo(0);
    const outcome = await reserveInterview(deps, reservationInput(ticket));
    expect(outcome).toMatchObject({
      kind: "reserved",
      reservation: { benefitApplied: false },
      benefitReason: "window-expired",
    });
  });

  it.each([true, false])(
    "after the benefit window, consent=%s always reports window-expired",
    async (caseStudyConsent) => {
      const { deps } = createTestDependencies({
        nowEpochMilliseconds: fixedNowEpochMilliseconds + (bookingConfig.benefitWindowSeconds + 1) * 1000,
      });
      const ticket = await ticketIssuedSecondsAgo(0);
      const outcome = await reserveInterview(
        deps,
        reservationInput(ticket, { caseStudyConsent }),
      );
      expect(outcome).toMatchObject({
        kind: "reserved",
        reservation: { benefitApplied: false },
        benefitReason: "window-expired",
      });
    },
  );

  it("without consent inside the window and no seat left reports seats-full", async () => {
    const { deps } = createTestDependencies({ config: oneBenefitSeatConfig });
    const firstTicket = await ticketIssuedSecondsAgo(60, 1);
    await reserveInterview(
      deps,
      reservationInput(firstTicket, {
        companyName: "株式会社デルタ",
        email: "delta@delta.example.net",
        startsAtIso: "2027-01-13T05:00:00.000Z",
      }),
    );

    const secondTicket = await ticketIssuedSecondsAgo(60, 2);
    const outcome = await reserveInterview(
      deps,
      reservationInput(secondTicket, {
        caseStudyConsent: false,
        companyName: "株式会社イプシロン",
        email: "epsilon@epsilon.example.net",
        startsAtIso: "2027-01-13T06:00:00.000Z",
      }),
    );
    expect(outcome).toMatchObject({
      kind: "reserved",
      reservation: { benefitApplied: false },
      benefitReason: "seats-full",
    });
  });

  it("with consent inside the window and no seat left the benefit reason is seats-full", async () => {
    const { deps } = createTestDependencies({ config: oneBenefitSeatConfig });
    const firstTicket = await ticketIssuedSecondsAgo(60, 1);
    const firstOutcome = await reserveInterview(
      deps,
      reservationInput(firstTicket, {
        companyName: "株式会社アルファ",
        email: "alpha@alpha.example.net",
        startsAtIso: "2027-01-13T05:00:00.000Z",
      }),
    );
    expect(firstOutcome).toMatchObject({ kind: "reserved", reservation: { benefitApplied: true } });

    const secondTicket = await ticketIssuedSecondsAgo(60, 2);
    const secondOutcome = await reserveInterview(
      deps,
      reservationInput(secondTicket, {
        companyName: "株式会社ベータ",
        email: "beta@beta.example.net",
        startsAtIso: "2027-01-13T06:00:00.000Z",
      }),
    );
    expect(secondOutcome).toMatchObject({
      kind: "reserved",
      reservation: { benefitApplied: false },
      benefitReason: "seats-full",
    });
  });

  it("with consent inside the window and the same company already benefited the reason is company-already-used", async () => {
    const { deps } = createTestDependencies();
    const firstTicket = await ticketIssuedSecondsAgo(60, 1);
    const firstOutcome = await reserveInterview(
      deps,
      reservationInput(firstTicket, {
        companyName: "株式会社ガンマ",
        email: "first@gamma-one.example.net",
        startsAtIso: "2027-01-13T05:00:00.000Z",
      }),
    );
    expect(firstOutcome).toMatchObject({ kind: "reserved", reservation: { benefitApplied: true } });

    const secondTicket = await ticketIssuedSecondsAgo(60, 2);
    const secondOutcome = await reserveInterview(
      deps,
      reservationInput(secondTicket, {
        companyName: "株式会社ガンマ",
        email: "second@gamma-two.example.net",
        startsAtIso: "2027-01-13T06:00:00.000Z",
      }),
    );
    expect(secondOutcome).toMatchObject({
      kind: "reserved",
      reservation: { benefitApplied: false },
      benefitReason: "company-already-used",
    });
  });
});
