import { afterEach, describe, expect, it, vi } from "vitest";
import { createTestDependencies, ticketIssuedSecondsAgo } from "../test-support/booking-fixture.ts";
import { getTicketStatus } from "./get-ticket-status.ts";
import type { BookingDependencies } from "./booking-dependencies.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("getTicketStatus keeps answering when recording the QR open fails", () => {
  it("returns the same status as a run whose write succeeds, and logs the failure", async () => {
    const ticket = await ticketIssuedSecondsAgo(60);
    const { deps: healthyDeps } = createTestDependencies();
    const expected = await getTicketStatus(healthyDeps, ticket);

    const { deps, store } = createTestDependencies();
    const failingDeps: BookingDependencies = {
      ...deps,
      store: {
        ...store,
        recordTicketFirstEvent: () => {
          throw new Error("forced write failure");
        },
      },
    };
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const actual = await getTicketStatus(failingDeps, ticket);

    expect(expected.kind).toBe("found");
    expect(actual).toEqual(expected);
    expect(store.countTicketHourlyEvents()).toEqual([]);
    expect(logged).toHaveBeenCalledWith("ticket QR-open event not recorded: forced write failure");
  });
});
