import { describe, expect, it } from "vitest";
import { handleBookingRequest } from "./booking-routes.ts";
import {
  createTestDependencies,
  reservationInput,
  ticketIssuedSecondsAgo,
} from "../../test-support/booking-fixture.ts";

const base = "https://booking.example.com";

describe("PUT /api/interviews/{ticket} response", () => {
  it.each([
    { email: "invitee@example.org" },
    { email: "another.person@example.co.jp" },
  ])("a successful booking returns invitedEmail $email", async ({ email }) => {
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
          email,
          caseStudyConsent: true,
        }),
      }),
      deps,
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ invitedEmail: email });
  });
});
