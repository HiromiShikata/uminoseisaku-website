import { describe, expect, it } from "vitest";
import {
  createGoogleCalendarInterviewAdapter,
  GoogleCalendarRequestError,
} from "./google-calendar-interview-adapter.ts";
import {
  createEnvironmentAccessTokenProvider,
  createRefreshTokenAccessTokenProvider,
} from "./access-token-provider.ts";

type Recorded = { url: string; method: string; headers: Headers; body: string };

const fakeFetch = (responder: (recorded: Recorded) => Response) => {
  const calls: Recorded[] = [];
  const fetchFn = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const recorded: Recorded = {
      url: String(input),
      method: init?.method ?? "GET",
      headers: new Headers(init?.headers),
      body: typeof init?.body === "string" ? init.body : "",
    };
    calls.push(recorded);
    return responder(recorded);
  }) as typeof fetch;
  return { fetchFn, calls };
};

const jsonResponse = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const adapterWith = (fetchFn: typeof fetch) =>
  createGoogleCalendarInterviewAdapter({
    config: {
      apiBaseUrl: "https://calendar.example.test/calendar/v3",
      hostCalendarIds: ["host-a@example.com", "host-b@example.com"],
      eventCalendarId: "event-calendar@example.com",
      timeZone: "Asia/Tokyo",
    },
    tokens: createEnvironmentAccessTokenProvider("token-for-test"),
    fetchFn,
  });

describe("google calendar interview adapter", () => {
  it("merges the busy intervals of every host calendar from freeBusy", async () => {
    const { fetchFn, calls } = fakeFetch(() =>
      jsonResponse(200, {
        calendars: {
          "host-a@example.com": { busy: [{ start: "2027-01-13T05:00:00Z", end: "2027-01-13T05:30:00Z" }] },
          "host-b@example.com": { busy: [{ start: "2027-01-13T06:00:00Z", end: "2027-01-13T06:30:00Z" }] },
        },
      }),
    );
    const busy = await adapterWith(fetchFn).listBusyIntervals(
      Date.parse("2027-01-13T00:00:00Z"),
      Date.parse("2027-01-14T00:00:00Z"),
    );
    expect(busy).toEqual([
      { startEpochMilliseconds: Date.parse("2027-01-13T05:00:00Z"), endEpochMilliseconds: Date.parse("2027-01-13T05:30:00Z") },
      { startEpochMilliseconds: Date.parse("2027-01-13T06:00:00Z"), endEpochMilliseconds: Date.parse("2027-01-13T06:30:00Z") },
    ]);
    expect(calls[0].url).toBe("https://calendar.example.test/calendar/v3/freeBusy");
    expect(calls[0].headers.get("Authorization")).toBe("Bearer token-for-test");
  });

  it("fails a freeBusy answer that reports an error for a calendar", async () => {
    const { fetchFn } = fakeFetch(() =>
      jsonResponse(200, { calendars: { "host-a@example.com": { errors: [{ reason: "notFound" }] }, "host-b@example.com": {} } }),
    );
    await expect(
      adapterWith(fetchFn).listBusyIntervals(0, 1),
    ).rejects.toBeInstanceOf(GoogleCalendarRequestError);
  });

  it("creates the event with a Meet request, guests, and sendUpdates=all", async () => {
    const { fetchFn, calls } = fakeFetch(() =>
      jsonResponse(200, {
        id: "evt-1",
        conferenceData: { entryPoints: [{ entryPointType: "video", uri: "https://meet.example.test/abc" }] },
      }),
    );
    const created = await adapterWith(fetchFn).createInterviewEvent({
      requestId: "ticket-1",
      startEpochMilliseconds: Date.parse("2027-01-13T05:00:00Z"),
      durationMinutes: 30,
      summary: "面接",
      description: "ticket:ticket-1",
      attendeeEmails: ["visitor@example.com", "host@example.com"],
    });
    expect(created).toEqual({ calendarEventId: "evt-1", meetUrl: "https://meet.example.test/abc" });
    expect(calls[0].url).toBe(
      "https://calendar.example.test/calendar/v3/calendars/event-calendar%40example.com/events?conferenceDataVersion=1&sendUpdates=all",
    );
    const sent = JSON.parse(calls[0].body);
    expect(sent.start).toEqual({ dateTime: "2027-01-13T05:00:00.000Z", timeZone: "Asia/Tokyo" });
    expect(sent.end.dateTime).toBe("2027-01-13T05:30:00.000Z");
    expect(sent.attendees).toEqual([{ email: "visitor@example.com" }, { email: "host@example.com" }]);
    expect(sent.conferenceData.createRequest).toEqual({
      requestId: "ticket-1",
      conferenceSolutionKey: { type: "hangoutsMeet" },
    });
  });

  it.each([
    { name: "HTTP 403 from insert", status: 403 },
    { name: "HTTP 500 from insert", status: 500 },
  ])("maps $name to an error", async ({ status }) => {
    const { fetchFn } = fakeFetch(() => new Response("{}", { status }));
    await expect(
      adapterWith(fetchFn).createInterviewEvent({
        requestId: "t",
        startEpochMilliseconds: 0,
        durationMinutes: 30,
        summary: "s",
        description: "d",
        attendeeEmails: [],
      }),
    ).rejects.toMatchObject({ status });
  });

  it("rejects an event response without a Meet link", async () => {
    const { fetchFn } = fakeFetch(() => jsonResponse(200, { id: "evt-2" }));
    await expect(
      adapterWith(fetchFn).createInterviewEvent({
        requestId: "t",
        startEpochMilliseconds: 0,
        durationMinutes: 30,
        summary: "s",
        description: "d",
        attendeeEmails: [],
      }),
    ).rejects.toThrow("no id or Meet link");
  });
});

describe("refresh token access token provider", () => {
  it("exchanges the refresh token once and reuses the token until it nears expiry", async () => {
    let now = 0;
    const { fetchFn, calls } = fakeFetch(() => jsonResponse(200, { access_token: "fresh", expires_in: 3600 }));
    const provider = createRefreshTokenAccessTokenProvider({
      clientId: "client-id-for-test",
      clientSecret: "client-secret-for-test",
      refreshToken: "refresh-for-test",
      tokenEndpoint: "https://oauth.example.test/token",
      fetchFn,
      nowEpochMilliseconds: () => now,
    });
    expect(await provider.getAccessToken()).toBe("fresh");
    expect(await provider.getAccessToken()).toBe("fresh");
    expect(calls).toHaveLength(1);
    now = 3600 * 1000;
    await provider.getAccessToken();
    expect(calls).toHaveLength(2);
  });

  it("fails when the token endpoint refuses", async () => {
    const { fetchFn } = fakeFetch(() => new Response("{}", { status: 401 }));
    const provider = createRefreshTokenAccessTokenProvider({
      clientId: "c",
      clientSecret: "s",
      refreshToken: "r",
      tokenEndpoint: "https://oauth.example.test/token",
      fetchFn,
      nowEpochMilliseconds: () => 0,
    });
    await expect(provider.getAccessToken()).rejects.toThrow("HTTP 401");
  });
});
