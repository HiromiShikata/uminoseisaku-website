import { describe, expect, it } from "vitest";
import { handleBookingRequest } from "./booking-routes.ts";
import {
  createTestDependencies,
  reservationInput,
  ticketIssuedSecondsAgo,
} from "../../test-support/booking-fixture.ts";

const base = "https://booking.example.com";

describe("PUT /api/interviews/{ticket} benefit reason", () => {
  it("a booking sent without case-study consent responds with benefitReason no-consent", async () => {
    const { deps } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(60);
    const response = await handleBookingRequest(
      new Request(`${base}/api/interviews/${ticket}`, {
        method: "PUT",
        body: JSON.stringify({
          applicantSlug: reservationInput(ticket).applicantSlug,
          startsAt: "2027-01-13T05:00:00.000Z",
          companyName: "株式会社テスト",
          personName: "テスト 太郎",
          email: "invitee@example.org",
          caseStudyConsent: false,
        }),
      }),
      deps,
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ benefitApplied: false, benefitReason: "no-consent" });
  });
});
