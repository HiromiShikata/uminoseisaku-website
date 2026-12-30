import { createServer } from "node:http";

const port = Number(process.env.FAKE_CALENDAR_PORT ?? "8799");
let eventCounter = 0;
const createdEvents: unknown[] = [];

const readBody = (request: import("node:http").IncomingMessage): Promise<string> =>
  new Promise((resolve) => {
    let text = "";
    request.on("data", (chunk: Buffer) => {
      text += chunk.toString("utf8");
    });
    request.on("end", () => resolve(text));
  });

createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://127.0.0.1:${port}`);
  const body = await readBody(request);
  response.setHeader("Content-Type", "application/json");
  if (request.method === "POST" && url.pathname === "/calendar/v3/freeBusy") {
    const parsed = JSON.parse(body) as { items: { id: string }[] };
    const calendars = Object.fromEntries(parsed.items.map((item) => [item.id, { busy: [] }]));
    response.end(JSON.stringify({ calendars }));
    return;
  }
  if (request.method === "POST" && url.pathname.startsWith("/calendar/v3/calendars/") && url.pathname.endsWith("/events")) {
    eventCounter += 1;
    createdEvents.push(JSON.parse(body));
    response.end(
      JSON.stringify({
        id: `fake-event-${eventCounter}`,
        hangoutLink: `https://meet.example.com/fake-${eventCounter}`,
      }),
    );
    return;
  }
  if (request.method === "GET" && url.pathname === "/created") {
    response.end(JSON.stringify(createdEvents));
    return;
  }
  response.statusCode = 404;
  response.end("{}");
}).listen(port, "127.0.0.1", () => {
  process.stdout.write(`fake calendar listening on ${port}\n`);
});
