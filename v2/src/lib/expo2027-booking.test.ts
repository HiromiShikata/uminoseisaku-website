import { describe, expect, it } from "vitest";
import {
  benefitHeadlineFor,
  formatCountdown,
  formatJapanDateTime,
  formatYen,
  groupSlotsByJapanDate,
  halfMonthlyFeeYen,
  priceLinesFor,
  visibleDayCount,
} from "./expo2027-booking";

describe("formatCountdown", () => {
  it.each([
    { seconds: 522, expected: "8:42" },
    { seconds: 600, expected: "10:00" },
    { seconds: 5, expected: "0:05" },
    { seconds: 0, expected: "0:00" },
    { seconds: -3, expected: "0:00" },
  ])("$seconds seconds -> $expected", ({ seconds, expected }) => {
    expect(formatCountdown(seconds)).toBe(expected);
  });
});

describe("benefitHeadlineFor", () => {
  it.each([
    { status: "open", expected: null },
    { status: "expired", expected: "半額の受付は終了しました" },
    { status: "full", expected: "半額の10社は受付を終了しました" },
  ] as const)("$status -> $expected", ({ status, expected }) => {
    expect(benefitHeadlineFor(status)).toBe(expected);
  });
});

describe("money and dates", () => {
  it("halves the monthly fee and formats yen", () => {
    expect(formatYen(halfMonthlyFeeYen(80000))).toBe("40,000円");
  });

  it("shows the Japan date and time for a UTC instant", () => {
    expect(formatJapanDateTime("2027-01-13T05:00:00.000Z")).toEqual({
      dateLabel: "1月13日（水）",
      timeLabel: "14:00",
    });
  });

  it("groups slots by Japan calendar day, keeping order", () => {
    const groups = groupSlotsByJapanDate([
      { startsAtIso: "2027-01-13T04:00:00.000Z" },
      { startsAtIso: "2027-01-13T04:30:00.000Z" },
      { startsAtIso: "2027-01-14T05:00:00.000Z" },
    ]);
    expect(groups.map((group) => group.dateKey)).toEqual([
      "2027-01-13",
      "2027-01-14",
    ]);
    expect(groups[0].startsAtIsos).toHaveLength(2);
  });
});

describe("priceLinesFor", () => {
  it.each([
    {
      caseStudyConsent: true,
      expected: [
        "最初の3か月 月額 40,000円（税抜）",
        "その後 月額 80,000円（税抜）",
      ],
    },
    {
      caseStudyConsent: false,
      expected: ["月額 80,000円（税抜）"],
    },
  ])(
    "with caseStudyConsent $caseStudyConsent returns the price lines",
    ({ caseStudyConsent, expected }) => {
      expect(priceLinesFor({ monthlyFeeYen: 80000, caseStudyConsent })).toEqual(
        expected,
      );
    },
  );
});

describe("visibleDayCount", () => {
  it("shows five days of interview slots", () => {
    expect(visibleDayCount).toBe(5);
  });
});
