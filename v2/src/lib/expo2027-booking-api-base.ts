export const expo2027BookingApiDefault =
  "https://expo2027osaka-booking.web-proxy-script.workers.dev";

export const resolveBookingApiBase = (
  override: string | undefined,
  committedDefault: string,
): string => {
  const resolved = (override ?? "").trim() || committedDefault.trim();
  if (resolved.length === 0) {
    throw new Error(
      "PUBLIC_BOOKING_API_BASE is empty and no committed booking API address is set",
    );
  }
  return resolved;
};
