import { createServer, type IncomingMessage } from "node:http";

const port = Number(process.env.FAKE_CALENDAR_PORT ?? "8799");
const conferenceMode = process.env.FAKE_CALENDAR_CONFERENCE ?? "success";
const loseNextInsertResponse = process.env.FAKE_CALENDAR_LOSE_NEXT_INSERT === "1";
const refreshToken = process.env.FAKE_REFRESH_TOKEN ?? "ci-fake-refresh-token";
const revokedRefreshToken = process.env.FAKE_REVOKED_REFRESH_TOKEN ?? "ci-revoked-refresh-token";
const tokenExpiresInSeconds = Number(process.env.FAKE_TOKEN_EXPIRES_IN ?? "3600");

type StoredEvent = {
  id: string;
  body: Record<string, unknown>;
  deleted: boolean;
  hangoutLink: string | null;
};

const eventsById = new Map<string, StoredEvent>();
let meetCounter = 0;
let loseResponseArmed = loseNextInsertResponse;
let accessTokenCounter = 0;
const issuedAccessTokens = new Map<string, number>();

const readBody = (request: IncomingMessage): Promise<string> =>
  new Promise((resolve) => {
    let text = "";
    request.on("data", (chunk: Buffer) => {
      text += chunk.toString("utf8");
    });
    request.on("end", () => resolve(text));
  });

const busyIntervals = (): { start: string; end: string }[] =>
  [...eventsById.values()]
    .filter((event) => !event.deleted)
    .map((event) => {
      const start = (event.body.start as { dateTime: string }).dateTime;
      const end = (event.body.end as { dateTime: string }).dateTime;
      return { start, end };
    });

const eventIdFromPath = (pathname: string): string | null => {
  const match = /\/events\/([^/]+)$/.exec(pathname);
  return match === null ? null : decodeURIComponent(match[1]);
};

const authorized = (request: IncomingMessage): boolean => {
  const authorization = request.headers.authorization;
  if (authorization === undefined || !authorization.startsWith("Bearer ")) return false;
  const accessToken = authorization.slice("Bearer ".length);
  const expiresAt = issuedAccessTokens.get(accessToken);
  return expiresAt !== undefined && expiresAt > Date.now();
};

createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://127.0.0.1:${port}`);
  const body = await readBody(request);
  response.setHeader("Content-Type", "application/json");
  if (request.method === "POST" && url.pathname === "/token") {
    const form = new URLSearchParams(body);
    const requestedRefreshToken = form.get("refresh_token");
    process.stdout.write(`token request grant_type=${form.get("grant_type")}\n`);
    if (form.get("grant_type") !== "refresh_token" || requestedRefreshToken === revokedRefreshToken) {
      response.statusCode = 400;
      response.end(JSON.stringify({ error: "invalid_grant" }));
      return;
    }
    if (requestedRefreshToken !== refreshToken) {
      response.statusCode = 400;
      response.end(JSON.stringify({ error: "invalid_grant" }));
      return;
    }
    accessTokenCounter += 1;
    const accessToken = `fake-access-token-${accessTokenCounter}`;
    issuedAccessTokens.set(accessToken, Date.now() + tokenExpiresInSeconds * 1000);
    response.end(
      JSON.stringify({ access_token: accessToken, expires_in: tokenExpiresInSeconds, token_type: "Bearer" }),
    );
    return;
  }
  if (url.pathname.startsWith("/calendar/v3/") && !authorized(request)) {
    response.statusCode = 401;
    response.end(JSON.stringify({ error: { code: 401, message: "Invalid Credentials" } }));
    return;
  }
  if (request.method === "POST" && url.pathname === "/calendar/v3/freeBusy") {
    const parsed = JSON.parse(body) as { items: { id: string }[] };
    const busy = busyIntervals();
    const calendars = Object.fromEntries(parsed.items.map((item) => [item.id, { busy }]));
    response.end(JSON.stringify({ calendars }));
    return;
  }
  if (request.method === "POST" && url.pathname.startsWith("/calendar/v3/calendars/") && url.pathname.endsWith("/events")) {
    const sent = JSON.parse(body) as Record<string, unknown> & { id: string };
    const existing = eventsById.get(sent.id);
    if (existing !== undefined) {
      response.statusCode = 409;
      response.end(JSON.stringify({ error: { code: 409, message: "The requested identifier already exists." } }));
      return;
    }
    meetCounter += 1;
    const pendingConference = conferenceMode === "pending";
    const hangoutLink = pendingConference ? null : `https://meet.example.com/fake-${meetCounter}`;
    eventsById.set(sent.id, { id: sent.id, body: sent, deleted: false, hangoutLink });
    if (loseResponseArmed) {
      loseResponseArmed = false;
      request.socket.destroy();
      return;
    }
    response.end(
      JSON.stringify({
        id: sent.id,
        ...(hangoutLink === null ? {} : { hangoutLink }),
        conferenceData: {
          createRequest: { status: { statusCode: pendingConference ? "pending" : "success" } },
        },
      }),
    );
    return;
  }
  const eventId = eventIdFromPath(url.pathname);
  if (eventId !== null && request.method === "GET") {
    const stored = eventsById.get(eventId);
    if (stored === undefined) {
      response.statusCode = 404;
      response.end("{}");
      return;
    }
    if (stored.deleted) {
      response.statusCode = 410;
      response.end("{}");
      return;
    }
    response.end(JSON.stringify({ id: stored.id, hangoutLink: stored.hangoutLink ?? undefined }));
    return;
  }
  if (eventId !== null && request.method === "DELETE") {
    const stored = eventsById.get(eventId);
    if (stored === undefined || stored.deleted) {
      response.statusCode = 410;
      response.end("{}");
      return;
    }
    stored.deleted = true;
    response.statusCode = 204;
    response.end();
    return;
  }
  if (request.method === "GET" && url.pathname === "/created") {
    response.end(JSON.stringify([...eventsById.values()].map((event) => event.body)));
    return;
  }
  response.statusCode = 404;
  response.end("{}");
}).listen(port, "127.0.0.1", () => {
  process.stdout.write(`fake calendar listening on ${port}\n`);
});
