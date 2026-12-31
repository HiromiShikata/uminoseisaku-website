export const expo2027BookingCommittedValue = false;

export const expo2027BookingEnabled = (override = process.env.EXPO2027_BOOKING_ENABLED) => {
  if (override === undefined || override === "") return expo2027BookingCommittedValue;
  return override === "1";
};
