import type { BookingDependencies } from "../../usecase/booking-dependencies.ts";
import { isGoogleOAuthTokenError } from "../google-calendar/access-token-provider.ts";
import { constantTimeEquals } from "../../domain/constant-time-equals.ts";
import { getExpoReservationSummary } from "../../usecase/get-expo-reservation-summary.ts";
import { getTicketHourlyMetrics } from "../../usecase/get-ticket-hourly-metrics.ts";
import { getTicketStatus } from "../../usecase/get-ticket-status.ts";
import { listInterviewSlots } from "../../usecase/list-interview-slots.ts";
import {
  reserveInterview,
  type ReserveInterviewOutcome,
} from "../../usecase/reserve-interview.ts";
import { handleCloudPrntRequest } from "./cloudprnt-routes.ts";
import { handleStaffExitRequest } from "./staff-exit-routes.ts";

const jsonResponse = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

const reserveStatus = (outcome: ReserveInterviewOutcome): Response => {
  switch (outcome.kind) {
    case "reserved":
    case "already-reserved":
      return jsonResponse(200, {
        startsAt: outcome.reservation.startsAtIso,
        applicantSlug: outcome.reservation.applicantSlug,
        meetUrl: outcome.reservation.meetUrl,
        benefitApplied: outcome.reservation.benefitApplied,
        invitedEmail: outcome.kind === "reserved" ? outcome.invitedEmail : null,
        benefitReason: outcome.kind === "reserved" ? outcome.benefitReason : null,
      });
    case "invalid-ticket":
      return jsonResponse(403, { error: "invalid-ticket" });
    case "invalid-input":
      return jsonResponse(400, { error: "invalid-input", field: outcome.reason });
    case "slot-unavailable":
      return jsonResponse(409, { error: "slot-unavailable" });
    case "daily-limit-reached":
      return jsonResponse(409, { error: "daily-limit-reached" });
    case "reservation-in-progress":
      return jsonResponse(409, { error: "reservation-in-progress" });
    case "calendar-failed":
      return jsonResponse(502, { error: "calendar-failed" });
    case "calendar-auth-failed":
      console.error(`calendar token refresh failed: ${outcome.code}`);
      return jsonResponse(502, { error: "calendar-auth-failed" });
  }
};

const readJsonBody = async (request: Request): Promise<unknown | undefined> => {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
};

const isReserveBody = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

export const handleBookingRequest = async (
  request: Request,
  deps: BookingDependencies,
): Promise<Response> => {
  try {
    return await routeBookingRequest(request, deps);
  } catch (error) {
    if (isGoogleOAuthTokenError(error)) {
      console.error(`calendar token refresh failed: ${error.code}`);
      const path = new URL(request.url).pathname;
      return jsonResponse(path === "/api/interview-slots" ? 503 : 502, { error: "calendar-auth-failed" });
    }
    console.error("booking request failed", request.method, new URL(request.url).pathname, error);
    return jsonResponse(502, { error: "calendar-unavailable" });
  }
};

const routeBookingRequest = async (
  request: Request,
  deps: BookingDependencies,
): Promise<Response> => {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;
  if (path === "/cloudprnt") return handleCloudPrntRequest(request, deps, deps.clock.nowEpochMilliseconds());
  if (path === "/staff/exit" || path.startsWith("/api/staff/exit/")) return handleStaffExitRequest(request, deps, deps.clock.nowEpochMilliseconds());

  const ticketMatch = /^\/api\/tickets\/([^/]+)$/.exec(path);
  if (method === "GET" && ticketMatch) {
    const status = await getTicketStatus(deps, decodeURIComponent(ticketMatch[1]));
    if (status.kind === "invalid") {
      return jsonResponse(200, { benefitStatus: "invalid" });
    }
    return jsonResponse(200, {
      benefitStatus: status.benefitStatus,
      benefitRemainingSeconds: status.benefitRemainingSeconds,
      reservation: status.reservation
        ? {
            startsAt: status.reservation.startsAtIso,
            applicantSlug: status.reservation.applicantSlug,
            meetUrl: status.reservation.meetUrl,
            benefitApplied: status.reservation.benefitApplied,
          }
        : null,
    });
  }

  if (method === "GET" && path === "/api/interview-slots") {
    return jsonResponse(200, await listInterviewSlots(deps));
  }

  const interviewMatch = /^\/api\/interviews\/([^/]+)$/.exec(path);
  if (method === "PUT" && interviewMatch) {
    const body = await readJsonBody(request);
    if (!isReserveBody(body)) return jsonResponse(400, { error: "invalid-json" });
    const requestedKind = body.interviewKind;
    if (requestedKind !== undefined && requestedKind !== "human" && requestedKind !== "ai") {
      return jsonResponse(400, { error: "invalid-input", reason: "interviewKind" });
    }
    const outcome = await reserveInterview(deps, {
      ticketCode: decodeURIComponent(interviewMatch[1]),
      applicantSlug: String(body.applicantSlug ?? ""),
      startsAtIso: String(body.startsAt ?? ""),
      companyName: String(body.companyName ?? ""),
      personName: String(body.personName ?? ""),
      email: String(body.email ?? ""),
      caseStudyConsent: body.caseStudyConsent === true,
      interviewKind: requestedKind,
    });
    return reserveStatus(outcome);
  }

  if (method === "GET" && path === "/api/expo-reservations") {
    return jsonResponse(200, getExpoReservationSummary(deps));
  }

  if (method === "GET" && path === "/api/expo-reservations/hourly-metrics") {
    const configuredKey = deps.hourlyMetricsReadKey ?? "";
    if (configuredKey.length === 0) {
      return jsonResponse(503, { error: "not-configured" });
    }
    const presentedKey = request.headers.get("X-Metrics-Key") ?? "";
    if (!constantTimeEquals(presentedKey, configuredKey)) {
      return jsonResponse(403, { error: "invalid-key" });
    }
    return jsonResponse(200, getTicketHourlyMetrics(deps));
  }

  return jsonResponse(404, { error: "not-found" });
};
