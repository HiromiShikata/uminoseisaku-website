import { constantTimeEqual } from "../../domain/constant-time-equal.ts";
import { ticketBookingUrl, ticketValidSeconds } from "../../domain/ticket-print-job.ts";
import type { BookingDependencies } from "../../usecase/booking-dependencies.ts";
import { confirmTicketPrintJob, fetchTicketPrintJob, pollTicketPrinter } from "../../usecase/ticket-print.ts";
import { renderTicketLabelPng } from "../png/ticket-label-png.ts";

const jsonResponse = (status: number, body: unknown): Response => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const unauthorized = (): Response => new Response(null, { status: 401, headers: { "WWW-Authenticate": 'Basic realm="cloudprnt"' } });

const authenticated = (request: Request, password: string): boolean => {
  const header = request.headers.get("Authorization") ?? "";
  if (!header.startsWith("Basic ")) return false;
  try {
    const decoded = atob(header.slice(6));
    const separator = decoded.indexOf(":");
    return separator >= 0 && constantTimeEqual(decoded.slice(0, separator), "printer") && constantTimeEqual(decoded.slice(separator + 1), password);
  } catch { return false; }
};

export async function handleCloudPrntRequest(request: Request, deps: BookingDependencies, nowEpochMilliseconds: number): Promise<Response> {
  if (deps.cloudPrntBasicAuthPassword.length === 0) return jsonResponse(503, { error: "not-configured" });
  if (!authenticated(request, deps.cloudPrntBasicAuthPassword)) return unauthorized();
  const url = new URL(request.url);
  if (url.pathname !== "/cloudprnt") return jsonResponse(404, { error: "not-found" });
  if (request.method === "POST") {
    let body: unknown;
    try { body = await request.json(); } catch { return jsonResponse(400, { error: "invalid-json" }); }
    if (typeof body !== "object" || body === null) return jsonResponse(400, { error: "invalid-json" });
    const values = body as Record<string, unknown>;
    if (typeof values.printerMAC !== "string" || typeof values.statusCode !== "string") return jsonResponse(400, { error: "invalid-json" });
    const result = await pollTicketPrinter(deps, { printerMac: values.printerMAC, printerStatusCode: values.statusCode, nowEpochMilliseconds });
    return jsonResponse(200, result.jobReady ? { jobReady: true, mediaTypes: ["image/png"], jobToken: result.jobToken, deleteMethod: "DELETE" } : result);
  }
  if (request.method === "GET") {
    const token = url.searchParams.get("token");
    if (token === null || token.length === 0) return jsonResponse(400, { error: "invalid-input" });
    const result = await fetchTicketPrintJob(deps, { jobToken: token, nowEpochMilliseconds });
    if (result.kind === "not-found") return jsonResponse(404, { error: "not-found" });
    if (result.kind === "not-printable") return jsonResponse(409, { error: "not-printable" });
    if (result.kind === "serial-exhausted") return jsonResponse(503, { error: "serial-exhausted" });
    const body = renderTicketLabelPng({ templatePng: deps.ticketLabelTemplatePng, bookingUrl: ticketBookingUrl(result.ticketCode), expiresAtEpochSeconds: result.issuedAtEpochSeconds + ticketValidSeconds });
    return new Response(body, { headers: { "Content-Type": "image/png", "X-Star-Cut": "full; feed=true", "Cache-Control": "no-store" } });
  }
  if (request.method === "DELETE") {
    const token = url.searchParams.get("token");
    if (token === null || token.length === 0) return jsonResponse(400, { error: "invalid-input" });
    const result = await confirmTicketPrintJob(deps, { jobToken: token, printResultCode: url.searchParams.get("code") ?? "", nowEpochMilliseconds });
    return result.kind === "not-found" ? jsonResponse(404, { error: "not-found" }) : jsonResponse(200, { ok: true });
  }
  return jsonResponse(405, { error: "method-not-allowed" });
}
