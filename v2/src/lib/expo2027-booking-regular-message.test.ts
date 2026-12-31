import { describe, expect, it } from "vitest";
import { regularBookingMessageFor } from "./expo2027-booking";

describe("regularBookingMessageFor", () => {
  it.each([
    {
      reason: "company-already-used",
      expected:
        "半額は1社1名のため、通常の月額（80,000円・税抜）での予約です。",
    },
    {
      reason: "window-expired",
      expected:
        "10分を過ぎたため、通常の月額（80,000円・税抜）での予約です。",
    },
    {
      reason: "seats-full",
      expected:
        "半額の10社に届いたため、通常の月額（80,000円・税抜）での予約です。",
    },
    {
      reason: "no-consent",
      expected: "通常の月額（80,000円・税抜）での予約です。",
    },
    {
      reason: null,
      expected: "通常の月額（80,000円・税抜）での予約です。",
    },
  ] as const)(
    "reason $reason with a 80000 yen fee -> $expected",
    ({ reason, expected }) => {
      expect(regularBookingMessageFor({ reason, monthlyFeeYen: 80000 })).toBe(
        expected,
      );
    },
  );

  it("takes the fee from the input rather than a fixed value", () => {
    expect(
      regularBookingMessageFor({ reason: "seats-full", monthlyFeeYen: 95000 }),
    ).toBe("半額の10社に届いたため、通常の月額（95,000円・税抜）での予約です。");
  });
});
