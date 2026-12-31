import { DurableObject } from "cloudflare:workers";
import { handleBookingRequest } from "./adapter/rest/booking-routes.ts";
import { createDurableObjectExpoReservationStore, createExpoReservationTables } from "./adapter/durable-object/durable-object-expo-reservation-store.ts";
import { allowedOriginsFrom, requiredInterviewEnvironment, type BookingEnv } from "./config/booking-env.ts";
import { bookingDependenciesFromEnv } from "./app/booking-dependencies-from-env.ts";

const reservationObjectName = "expo2027osaka";

export class ExpoReservationObject extends DurableObject<BookingEnv> {
  private readonly store;

  constructor(ctx: DurableObjectState, env: BookingEnv) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      createExpoReservationTables(ctx.storage.sql);
    });
    this.store = createDurableObjectExpoReservationStore({
      sql: ctx.storage.sql,
      runAtomically: (work) => ctx.storage.transactionSync(work),
    });
  }

  async fetch(request: Request): Promise<Response> {
    const deps = bookingDependenciesFromEnv({ env: this.env, store: this.store });
    return handleBookingRequest(request, deps);
  }
}

const corsHeadersFor = (origin: string | null, env: BookingEnv): Headers => {
  const headers = new Headers();
  if (origin !== null && allowedOriginsFrom(env).includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Methods", "GET, PUT, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type");
    headers.set("Access-Control-Max-Age", "600");
    headers.append("Vary", "Origin");
  }
  return headers;
};

export default {
  async fetch(request: Request, env: BookingEnv): Promise<Response> {
    const origin = request.headers.get("Origin");
    const corsHeaders = corsHeadersFor(origin, env);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    const interview = requiredInterviewEnvironment(env);
    if (!interview.ok) {
      console.error(`booking server is not configured: set ${interview.missing.join(", ")} with wrangler secret put`);
      return new Response(JSON.stringify({ error: "not-configured" }), {
        status: 503,
        headers: { "Content-Type": "application/json", ...Object.fromEntries(corsHeaders) },
      });
    }
    const stub = env.EXPO_RESERVATION_OBJECT.get(
      env.EXPO_RESERVATION_OBJECT.idFromName(reservationObjectName),
    );
    const upstream = await stub.fetch(request);
    const headers = new Headers(upstream.headers);
    for (const [name, value] of corsHeaders) headers.set(name, value);
    return new Response(upstream.body, { status: upstream.status, headers });
  },
};
