import { describe, expect, it } from "vitest";
import { reserveInterview } from "../../usecase/reserve-interview.ts";
import { issueTicketCode } from "../../domain/ticket-code.ts";
import { bookingConfig } from "../../app/booking-dependencies-from-env.ts";
import {
  createTestDependencies,
  reservationInput,
  testApplicantSlug,
  testSigningKey,
} from "../../test-support/booking-fixture.ts";
import applicantsJson from "../../../../../v2/src/features/expo2027-booking/applicants.json";
import {
  createGoogleCalendarInterviewAdapter,
  GoogleCalendarRequestError,
} from "./google-calendar-interview-adapter.ts";
import {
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
    tokens: { getAccessToken: async () => "token-for-test" },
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
      interviewKind: "human",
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
        interviewKind: "human",
      }),
    ).rejects.toMatchObject({ status });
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

type SentEvent = {
  id?: string;
  summary: string;
  description: string;
  attendees: { email: string }[];
  guestsCanSeeOtherGuests?: boolean;
  extendedProperties?: { private?: Record<string, string> };
};

type CalendarRoute = (recorded: Recorded) => Response | Promise<Response>;

const clockStartEpochMilliseconds = Date.parse("2026-12-30T00:00:00+09:00");
const bookedStartsAtIso = "2027-01-22T01:00:00.000Z";
const retryStartsAtIso = "2027-01-22T02:00:00.000Z";
const eventIdPattern = /^[0-9a-v]{5,1024}$/;
const visitorEmail = "taro@example.com";
const visitorCompanyName = "株式会社テスト商事";
const visitorPersonName = "テスト 太郎";
const benefitLine = "最初の3か月は、月額が半額になります。";
const expectedBodyLines = [
  "ご予約ありがとうございます。",
  "開始時刻に、この予定の Google Meet のリンクからお入りください。",
  "30分、オンラインで、当社の担当がお話しします。",
  benefitLine,
  "日時を変えたいときは、この招待のメールにご返信ください。",
  "海野制作株式会社",
];

const applicantNameOf = (slug: string): string => {
  const entry = (applicantsJson as { slug: string; name: string }[]).find((item) => item.slug === slug);
  if (entry === undefined) throw new Error(`applicant ${slug} is not in the applicant list`);
  return entry.name;
};

const recordedFrom = (input: RequestInfo | URL, init?: RequestInit): Recorded => ({
  url: String(input),
  method: init?.method ?? "GET",
  headers: new Headers(init?.headers),
  body: typeof init?.body === "string" ? init.body : "",
});

const unexpectedCall = (recorded: Recorded): never => {
  throw new Error(`unexpected ${recorded.method} ${recorded.url}`);
};

const emptyFreeBusy = (): Response =>
  jsonResponse(200, {
    calendars: { "host-a@example.com": { busy: [] }, "host-b@example.com": { busy: [] } },
  });

const calendarFake = (routes: { insert: CalendarRoute; get?: CalendarRoute; remove?: CalendarRoute }) => {
  const calls: Recorded[] = [];
  const routeFor = (recorded: Recorded): CalendarRoute => {
    const path = new URL(recorded.url).pathname;
    if (recorded.method === "POST" && path.endsWith("/freeBusy")) return emptyFreeBusy;
    if (recorded.method === "POST" && path.endsWith("/events")) return routes.insert;
    if (recorded.method === "GET" && /\/events\/[^/]+$/.test(path)) return routes.get ?? unexpectedCall;
    if (recorded.method === "DELETE" && /\/events\/[^/]+$/.test(path)) return routes.remove ?? unexpectedCall;
    return unexpectedCall;
  };
  const fetchFn = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const recorded = recordedFrom(input, init);
    calls.push(recorded);
    return routeFor(recorded)(recorded);
  }) as typeof fetch;
  return { fetchFn, calls };
};

const insertCallsOf = (calls: Recorded[]): Recorded[] =>
  calls.filter((call) => call.method === "POST" && new URL(call.url).pathname.endsWith("/events"));

const sentEventOf = (call: Recorded): SentEvent => JSON.parse(call.body) as SentEvent;

const lastPathSegment = (url: string): string => new URL(url).pathname.split("/").pop() ?? "";

const echoInsert =
  (hangoutLink: string): CalendarRoute =>
  (recorded) =>
    jsonResponse(200, { id: sentEventOf(recorded).id, hangoutLink });

const ticketCodeFor = (serial: number): Promise<string> =>
  issueTicketCode({
    issuedAtEpochSeconds: Math.floor(clockStartEpochMilliseconds / 1000),
    serial,
    signingKey: testSigningKey,
  });

const bookingDepsWith = (fetchFn: typeof fetch) => {
  const { deps } = createTestDependencies({
    config: bookingConfig,
    nowEpochMilliseconds: clockStartEpochMilliseconds,
  });
  return { ...deps, calendar: adapterWith(fetchFn) };
};

const reservationRequest = (ticketCode: string, startsAtIso: string, caseStudyConsent = true) =>
  reservationInput(ticketCode, {
    applicantSlug: testApplicantSlug,
    startsAtIso,
    companyName: visitorCompanyName,
    email: visitorEmail,
    caseStudyConsent,
  });

describe("google calendar invitation for an interview reservation", () => {
  it("sends the invitation summary, body, private properties and guest visibility for a benefit reservation", async () => {
    const ticketCode = await ticketCodeFor(1);
    const { fetchFn, calls } = calendarFake({ insert: echoInsert("https://meet.example.test/benefit") });
    const outcome = await reserveInterview(bookingDepsWith(fetchFn), reservationRequest(ticketCode, bookedStartsAtIso));
    expect(outcome.kind).toBe("reserved");
    const [insert] = insertCallsOf(calls);
    expect(insert.url).toContain("conferenceDataVersion=1");
    expect(insert.url).toContain("sendUpdates=all");
    const sent = sentEventOf(insert);
    expect(sent.summary).toBe(`AI社員「${applicantNameOf(testApplicantSlug)}」の面接（30分・オンライン） 海野制作株式会社`);
    const bodyLines = sent.description.split("\n");
    expect(bodyLines.filter((line) => expectedBodyLines.includes(line))).toEqual(expectedBodyLines);
    expect(sent.description).not.toContain(visitorCompanyName);
    expect(sent.description).not.toContain(visitorPersonName);
    expect(sent.description).not.toContain(visitorEmail);
    expect(sent.extendedProperties?.private).toEqual({
      companyName: visitorCompanyName,
      personName: visitorPersonName,
      ticketCode,
    });
    expect(sent.guestsCanSeeOtherGuests).toBe(true);
  });

  it("leaves out the half-fee line when the reservation did not take the benefit", async () => {
    const ticketCode = await ticketCodeFor(1);
    const { fetchFn, calls } = calendarFake({ insert: echoInsert("https://meet.example.test/regular") });
    await reserveInterview(
      bookingDepsWith(fetchFn),
      reservationRequest(ticketCode, bookedStartsAtIso, false),
    );
    const bodyLines = sentEventOf(insertCallsOf(calls)[0]).description.split("\n");
    expect(bodyLines).not.toContain(benefitLine);
    expect(bodyLines.filter((line) => expectedBodyLines.includes(line))).toEqual(
      expectedBodyLines.filter((line) => line !== benefitLine),
    );
  });
});

describe("google calendar event id and lost responses", () => {
  it("derives the event id from the ticket code alone, in base32hex", async () => {
    const ticketA = await ticketCodeFor(1);
    const ticketB = await ticketCodeFor(2);
    const { fetchFn, calls } = calendarFake({ insert: echoInsert("https://meet.example.test/id") });
    const calendar = adapterWith(fetchFn);
    const eventFor = (requestId: string) => ({
      requestId,
      startEpochMilliseconds: Date.parse(bookedStartsAtIso),
      durationMinutes: 30,
      summary: "面接",
      description: "説明",
      attendeeEmails: [visitorEmail],
      interviewKind: "human" as const,
    });
    await calendar.createInterviewEvent(eventFor(ticketA));
    await calendar.createInterviewEvent(eventFor(ticketA));
    await calendar.createInterviewEvent(eventFor(ticketB));
    const [first, second, third] = insertCallsOf(calls).map((call) => sentEventOf(call).id);
    expect(first).toMatch(eventIdPattern);
    expect(third).toMatch(eventIdPattern);
    expect(second).toBe(first);
    expect(third).not.toBe(first);
  });

  it("confirms a reservation with no Meet link when Google reports the conference as pending", async () => {
    const ticketCode = await ticketCodeFor(1);
    const { fetchFn } = calendarFake({
      insert: (recorded) =>
        jsonResponse(200, {
          id: sentEventOf(recorded).id,
          conferenceData: { createRequest: { status: { statusCode: "pending" } } },
        }),
    });
    const outcome = await reserveInterview(bookingDepsWith(fetchFn), reservationRequest(ticketCode, bookedStartsAtIso));
    expect(outcome).toMatchObject({ kind: "reserved", reservation: { meetUrl: null } });
  });

  it("releases the reservation, deletes the event by its id when the insert response is lost, and books again with a new event", async () => {
    const ticketCode = await ticketCodeFor(1);
    let insertAttempts = 0;
    const { fetchFn, calls } = calendarFake({
      insert: (recorded) => {
        insertAttempts += 1;
        if (insertAttempts === 1) throw new TypeError("fetch failed: response lost after the event was created");
        return jsonResponse(200, { id: sentEventOf(recorded).id, hangoutLink: "https://meet.example.test/retry" });
      },
      remove: () => new Response(null, { status: 204 }),
    });
    const deps = bookingDepsWith(fetchFn);
    const first = await reserveInterview(deps, reservationRequest(ticketCode, bookedStartsAtIso));
    expect(first.kind).toBe("calendar-failed");
    const firstId = sentEventOf(insertCallsOf(calls)[0]).id;
    expect(firstId).toMatch(eventIdPattern);
    expect(calls.filter((call) => call.method === "DELETE").map((call) => lastPathSegment(call.url))).toEqual([firstId]);
    expect(deps.store.findReservation(ticketCode)).toBeNull();
    const retry = await reserveInterview(deps, reservationRequest(ticketCode, retryStartsAtIso));
    expect(retry.kind).toBe("reserved");
    const retryId = sentEventOf(insertCallsOf(calls)[1]).id;
    expect(retryId).toMatch(eventIdPattern);
    expect(retryId).not.toBe(firstId);
  });

  it("treats an HTTP 409 on insert as the existing event, read back with events.get, without a second insert", async () => {
    const ticketCode = await ticketCodeFor(1);
    const existingMeetUrl = "https://meet.example.test/existing";
    const { fetchFn, calls } = calendarFake({
      insert: () => new Response("{}", { status: 409 }),
      get: (recorded) => jsonResponse(200, { id: lastPathSegment(recorded.url), hangoutLink: existingMeetUrl }),
    });
    const outcome = await reserveInterview(bookingDepsWith(fetchFn), reservationRequest(ticketCode, bookedStartsAtIso));
    const insertedId = sentEventOf(insertCallsOf(calls)[0]).id;
    expect(insertCallsOf(calls)).toHaveLength(1);
    expect(calls.filter((call) => call.method === "GET").map((call) => lastPathSegment(call.url))).toEqual([insertedId]);
    expect(outcome).toMatchObject({
      kind: "reserved",
      reservation: { calendarEventId: insertedId, meetUrl: existingMeetUrl },
    });
  });
});

describe("AI Google Calendar interview events", () => {
  it("omits Meet creation and host guests for an AI interview", async () => {
    const { fetchFn, calls } = fakeFetch(() => jsonResponse(200, { id: "ai-event" }));
    const created = await adapterWith(fetchFn).createInterviewEvent({
      requestId: "ai-ticket",
      startEpochMilliseconds: Date.parse("2027-01-22T00:00:00Z"),
      durationMinutes: 30,
      summary: "AI面接",
      description: "AIの案内",
      attendeeEmails: ["visitor@example.com"],
      interviewKind: "ai",
    });
    expect(created).toEqual({ calendarEventId: "ai-event", meetUrl: null });
    const sent = JSON.parse(calls[0].body) as Record<string, unknown>;
    expect(sent.attendees).toEqual([{ email: "visitor@example.com" }]);
    expect(sent).not.toHaveProperty("conferenceData");
  });
});

describe("google calendar API operations used by the worker", () => {
  it("calls only freeBusy and the event operations of the Calendar API", async () => {
    const allowedCalendarOperations = ["freeBusy.query", "events.insert", "events.get", "events.delete"];
    const operationOf = (call: Recorded): string => {
      const path = new URL(call.url).pathname;
      if (call.method === "POST" && path.endsWith("/freeBusy")) return "freeBusy.query";
      if (call.method === "POST" && path.endsWith("/events")) return "events.insert";
      if (call.method === "GET" && /\/events\/[^/]+$/.test(path)) return "events.get";
      if (call.method === "DELETE" && /\/events\/[^/]+$/.test(path)) return "events.delete";
      return `${call.method} ${path}`;
    };
    const success = calendarFake({ insert: echoInsert("https://meet.example.test/scope") });
    await reserveInterview(bookingDepsWith(success.fetchFn), reservationRequest(await ticketCodeFor(1), bookedStartsAtIso));
    const conflict = calendarFake({
      insert: () => new Response("{}", { status: 409 }),
      get: (recorded) => jsonResponse(200, { id: lastPathSegment(recorded.url), hangoutLink: "https://meet.example.test/scope" }),
    });
    await reserveInterview(bookingDepsWith(conflict.fetchFn), reservationRequest(await ticketCodeFor(2), bookedStartsAtIso));
    const lost = calendarFake({
      insert: () => {
        throw new TypeError("fetch failed");
      },
      remove: () => new Response(null, { status: 204 }),
    });
    await reserveInterview(bookingDepsWith(lost.fetchFn), reservationRequest(await ticketCodeFor(3), bookedStartsAtIso));
    const operations = [...success.calls, ...conflict.calls, ...lost.calls].map(operationOf);
    expect(operations).toEqual(expect.arrayContaining(allowedCalendarOperations));
    expect(operations.filter((operation) => !allowedCalendarOperations.includes(operation))).toEqual([]);
  });
});
