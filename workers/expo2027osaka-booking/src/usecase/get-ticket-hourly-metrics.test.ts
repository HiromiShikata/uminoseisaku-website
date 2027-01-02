import { describe, expect, it } from "vitest";
import { handleBookingRequest } from "../adapter/rest/booking-routes.ts";
import {
  createTestDependencies,
  fixedNowEpochMilliseconds,
  reservationInput,
  ticketIssuedSecondsAgo,
} from "../test-support/booking-fixture.ts";
import { getTicketHourlyMetrics } from "./get-ticket-hourly-metrics.ts";
import { getTicketStatus } from "./get-ticket-status.ts";

const hourOfFixedNow = "2027-01-13T00:00:00.000Z";

describe("getTicketHourlyMetrics", () => {
  it("counts a QR open once per ticket per hour and leaves out invalid tickets", async () => {
    const { deps } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(60);
    await getTicketStatus(deps, ticket);
    await getTicketStatus(deps, ticket);
    await getTicketStatus(deps, "INVALIDTICKET0000");
    const metrics = getTicketHourlyMetrics(deps);
    expect(metrics.hours).toEqual([
      { hourIso: hourOfFixedNow, printed: 0, qrOpened: 1, reservedBenefit: 0, reservedRegular: 0 },
    ]);
    expect(metrics.generatedAtIso).toBe(new Date(fixedNowEpochMilliseconds).toISOString());
  });

  it("splits confirmed reservations into benefit and regular and ignores pending ones", async () => {
    const { deps, store } = createTestDependencies();
    const regularTicket = await ticketIssuedSecondsAgo(60, 1);
    const consentTicket = await ticketIssuedSecondsAgo(60, 2);
    const regularResponse = await handleBookingRequest(
      new Request(`https://booking.example.com/api/interviews/${regularTicket}`, {
        method: "PUT",
        body: JSON.stringify({
          applicantSlug: reservationInput(regularTicket).applicantSlug,
          startsAt: "2027-01-13T05:00:00.000Z",
          companyName: "株式会社テスト",
          personName: "テスト 太郎",
          email: "invitee@example.org",
          caseStudyConsent: false,
        }),
      }),
      deps,
    );
    const consentResponse = await handleBookingRequest(
      new Request(`https://booking.example.com/api/interviews/${consentTicket}`, {
        method: "PUT",
        body: JSON.stringify({
          applicantSlug: reservationInput(consentTicket).applicantSlug,
          startsAt: "2027-01-13T06:00:00.000Z",
          companyName: "株式会社テスト",
          personName: "テスト 花子",
          email: "invitee2@example.org",
          caseStudyConsent: true,
        }),
      }),
      deps,
    );
    const regularBody = (await regularResponse.json()) as { benefitApplied: boolean };
    const consentBody = (await consentResponse.json()) as { benefitApplied: boolean };
    const expectedBenefit = Number(regularBody.benefitApplied) + Number(consentBody.benefitApplied);
    const expectedRegular = 2 - expectedBenefit;
    expect(regularResponse.status).toBe(200);
    expect(consentResponse.status).toBe(200);
    expect(store.findReservation(regularTicket)?.status).toBe("confirmed");
    expect(store.findReservation(consentTicket)?.status).toBe("confirmed");
    const metrics = getTicketHourlyMetrics(deps);
    expect(metrics.hours).toEqual([
      { hourIso: hourOfFixedNow, printed: 0, qrOpened: 0, reservedBenefit: expectedBenefit, reservedRegular: expectedRegular },
    ]);
  });
});
