import { constantTimeEqual } from "../../domain/constant-time-equal.ts";
import type { BookingDependencies } from "../../usecase/booking-dependencies.ts";
import { getTicketPrintStatus, requestTicketPrint, setExitStaffMessage } from "../../usecase/ticket-print.ts";
import { getExitStaffScreen } from "../../usecase/get-exit-staff-screen.ts";
import { staffExitPage } from "./staff-exit-page.ts";

const jsonResponse = (status: number, body: unknown): Response => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

export async function handleStaffExitRequest(request: Request, deps: BookingDependencies, nowEpochMilliseconds: number): Promise<Response> {
  if (deps.staffAccessKey.length === 0) return jsonResponse(503, { error: "not-configured" });
  const url = new URL(request.url);
  if (!constantTimeEqual(url.searchParams.get("key") ?? "", deps.staffAccessKey)) return jsonResponse(403, { error: "forbidden" });
  if (request.method === "GET" && url.pathname === "/staff/exit") return new Response(staffExitPage(), { headers: { "Content-Type": "text/html; charset=utf-8" } });
  if (request.method === "POST" && url.pathname === "/api/staff/exit/ticket-prints") return new Response(JSON.stringify(await requestTicketPrint(deps)), { status: 201, headers: { "Content-Type": "application/json; charset=utf-8" } });
  if (request.method === "GET" && url.pathname === "/api/staff/exit/status") return jsonResponse(200, { ...(await getTicketPrintStatus(deps, { nowEpochMilliseconds })), exitStaffMessage: deps.store.getExitStaffMessage(), screen: await getExitStaffScreen(deps, { nowEpochMilliseconds }) });
  if (request.method === "PUT" && url.pathname === "/api/staff/exit/message") {
    let body: unknown;
    try { body = await request.json(); } catch { return jsonResponse(400, { error: "invalid-json" }); }
    const message = typeof body === "object" && body !== null && "message" in body && typeof body.message === "string" ? body.message : "";
    const result = await setExitStaffMessage(deps, { message });
    return result.kind === "too-long" ? jsonResponse(400, { error: "message-too-long" }) : jsonResponse(200, { message: result.message });
  }
  return jsonResponse(404, { error: "not-found" });
}
