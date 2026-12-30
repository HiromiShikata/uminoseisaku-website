import { describe, expect, it } from "vitest";
import { expo2027BookingApiDefault, resolveBookingApiBase } from "./expo2027-booking-api-base";

const committedDefault = "https://expo2027osaka-booking.web-proxy-script.workers.dev";

describe("resolveBookingApiBase", () => {
  it("returns the override when it is a non-empty string", () => {
    expect(resolveBookingApiBase("https://override.example.test", committedDefault)).toBe(
      "https://override.example.test",
    );
  });

  it("returns the committed default when the override is undefined", () => {
    expect(resolveBookingApiBase(undefined, committedDefault)).toBe(committedDefault);
  });

  it("returns the committed default when the override is empty", () => {
    expect(resolveBookingApiBase("", committedDefault)).toBe(committedDefault);
  });

  it.each(["", "   "])("throws an error naming PUBLIC_BOOKING_API_BASE when both are empty or blank (%j)", (blank) => {
    expect(() => resolveBookingApiBase(blank, blank)).toThrow(Error);
    expect(() => resolveBookingApiBase(blank, blank)).toThrow("PUBLIC_BOOKING_API_BASE");
  });

  it("throws when the override is undefined and the committed default is blank", () => {
    expect(() => resolveBookingApiBase(undefined, "")).toThrow("PUBLIC_BOOKING_API_BASE");
  });

  it("exports the committed default booking API address", () => {
    expect(expo2027BookingApiDefault).toBe(committedDefault);
  });
});
