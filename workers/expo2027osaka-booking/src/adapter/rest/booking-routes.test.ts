import { describe, expect, it, vi } from "vitest";
import { handleBookingRequest } from "./booking-routes.ts";
import { createRefreshTokenAccessTokenProvider } from "../google-calendar/access-token-provider.ts";
import {
  createTestDependencies,
  reservationInput,
  ticketIssuedSecondsAgo,
} from "../../test-support/booking-fixture.ts";

const base = "https://booking.example.com";

describe("handleBookingRequest", () => {
  it.each([
    { name: "invalid ticket on GET returns invalid status", method: "GET", path: "/api/tickets/BADTICKET000000000", status: 200, body: { benefitStatus: "invalid" } },
    { name: "unknown route returns 404", method: "GET", path: "/api/nothing", status: 404, body: { error: "not-found" } },
  ])("$name", async ({ method, path, status, body }) => {
    const { deps } = createTestDependencies();
    const response = await handleBookingRequest(new Request(`${base}${path}`, { method }), deps);
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual(body);
  });

  it("a calendar failure while listing slots is answered as 502 with a JSON error", async () => {
    const { deps, calendar } = createTestDependencies();
    calendar.listBusyIntervals = async () => {
      throw new Error("freeBusy unavailable");
    };
    const response = await handleBookingRequest(new Request(`${base}/api/interview-slots`), deps);
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "calendar-unavailable" });
  });

  it("returns 502 and logs a redacted calendar auth failure for a reservation", async () => {
    const { deps, calendar } = createTestDependencies();
    const refreshToken = "refresh-token-that-must-not-be-logged";
    const provider = createRefreshTokenAccessTokenProvider({
      clientId: "client-id-for-test",
      clientSecret: "client-secret-that-must-not-be-logged",
      refreshToken,
      tokenEndpoint: "https://oauth.example.test/token",
      fetchFn: async () => new Response(JSON.stringify({ error: "invalid_grant" }), { status: 401 }),
      nowEpochMilliseconds: () => 0,
    });
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    calendar.listBusyIntervals = async () => {
      await provider.getAccessToken();
      return [];
    };
    const ticket = await ticketIssuedSecondsAgo(60);
    const response = await handleBookingRequest(
      new Request(`${base}/api/interviews/${ticket}`, {
        method: "PUT",
        body: JSON.stringify({ ...reservationInput(ticket), startsAt: reservationInput(ticket).startsAtIso }),
      }),
      deps,
    );
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "calendar-auth-failed" });
    expect(log).toHaveBeenCalledWith("calendar token refresh failed: invalid_grant");
    expect(log.mock.calls.flat().join(" ")).not.toContain(refreshToken);
    log.mockRestore();
  });

  it("PUT with an invalid ticket returns 403", async () => {
    const { deps } = createTestDependencies();
    const response = await handleBookingRequest(
      new Request(`${base}/api/interviews/BADTICKET000000000`, {
        method: "PUT",
        body: JSON.stringify(reservationInput("BADTICKET000000000")),
      }),
      deps,
    );
    expect(response.status).toBe(403);
  });

  it("PUT with a body that is not JSON returns 400", async () => {
    const { deps } = createTestDependencies();
    const response = await handleBookingRequest(
      new Request(`${base}/api/interviews/X`, { method: "PUT", body: "{" }),
      deps,
    );
    expect(response.status).toBe(400);
  });

  it("PUT that books returns 200 with the meet link and the benefit flag", async () => {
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
          email: "taro@example.com",
          caseStudyConsent: true,
        }),
      }),
      deps,
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      startsAt: "2027-01-13T05:00:00.000Z",
      benefitApplied: true,
      meetUrl: expect.stringContaining("https://meet.example.com/"),
    });
  });

  it("PUT for a slot already taken returns 409", async () => {
    const { deps } = createTestDependencies();
    const first = await ticketIssuedSecondsAgo(60, 1);
    const body = (ticket: string) =>
      JSON.stringify({
        applicantSlug: reservationInput(ticket).applicantSlug,
        startsAt: "2027-01-13T05:00:00.000Z",
        companyName: "会社A",
        personName: "A",
        email: "a@a.example",
        caseStudyConsent: false,
      });
    await handleBookingRequest(new Request(`${base}/api/interviews/${first}`, { method: "PUT", body: body(first) }), deps);
    const second = await ticketIssuedSecondsAgo(60, 2);
    const response = await handleBookingRequest(new Request(`${base}/api/interviews/${second}`, { method: "PUT", body: body(second) }), deps);
    expect(response.status).toBe(409);
  });

  it("PUT that loses the daily limit race returns a daily-limit error", async () => {
    const { deps, store } = createTestDependencies();
    deps.store = {
      ...store,
      insertPendingReservation: () => ({ kind: "daily-limit-reached" }),
    };
    const ticket = await ticketIssuedSecondsAgo(60);

    const response = await handleBookingRequest(
      new Request(`${base}/api/interviews/${ticket}`, {
        method: "PUT",
        body: JSON.stringify({ ...reservationInput(ticket), startsAt: reservationInput(ticket).startsAtIso }),
      }),
      deps,
    );

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "daily-limit-reached" });
  });

  it("the ticket status response carries no name, company or e-mail", async () => {
    const { deps } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(60);
    await handleBookingRequest(
      new Request(`${base}/api/interviews/${ticket}`, {
        method: "PUT",
        body: JSON.stringify({ ...reservationInput(ticket), companyName: "株式会社秘密商事", email: "secret@example.org" }),
      }),
      deps,
    );
    const response = await handleBookingRequest(new Request(`${base}/api/tickets/${ticket}`), deps);
    const text = await response.text();
    expect(text).not.toContain("秘密商事");
    expect(text).not.toContain("secret@example.org");
  });

  it("returns the AI slot fields from the slots endpoint", async () => {
    const { deps } = createTestDependencies({
      config: {
        ...createTestDependencies().deps.config,
        aiInterviewEnabled: true,
        aiOpeningHourJst: 0,
        aiClosingHourJst: 24,
        aiConcurrentLimit: 3,
        firstBookableDayJst: "2027-01-23",
        lastBookableDayJst: "2027-01-23",
      },
      nowEpochMilliseconds: Date.parse("2027-01-21T15:00:00.000Z"),
    });
    const response = await handleBookingRequest(new Request(`${base}/api/interview-slots`), deps);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      aiInterviewEnabled: true,
      aiSlotStartsIso: expect.arrayContaining(["2027-01-22T15:00:00.000Z", "2027-01-23T14:30:00.000Z"]),
    });
  });

  it("rejects a reservation body with an unknown interview kind", async () => {
    const { deps } = createTestDependencies();
    const ticket = await ticketIssuedSecondsAgo(60);
    const response = await handleBookingRequest(
      new Request(`${base}/api/interviews/${ticket}`, {
        method: "PUT",
        body: JSON.stringify({ ...reservationInput(ticket), startsAt: reservationInput(ticket).startsAtIso, interviewKind: "robot" }),
      }),
      deps,
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid-input", reason: "interviewKind" });
  });
});
