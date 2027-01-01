import { describe, expect, it } from "vitest";
import { isPublicOnDate, publicationStartInstant } from "./publication";

describe("publicationStartInstant", () => {
  it.each([
    { publishDate: "2026-03-02", expected: "2026-03-01T15:00:00.000Z" },
    { publishDate: "2026-02-28", expected: "2026-02-27T15:00:00.000Z" },
  ])(
    "returns the Asia/Tokyo midnight instant for $publishDate",
    ({ publishDate, expected }) => {
      expect(publicationStartInstant(publishDate).toISOString()).toBe(expected);
    },
  );

  it.each(["2026-02-30", "2026/03/02", "2026-3-02", "not-a-date"])(
    "rejects invalid publish date %s with the input in the error",
    (publishDate) => {
      expect(() => publicationStartInstant(publishDate)).toThrow(publishDate);
    },
  );
});

describe("isPublicOnDate", () => {
  it.each([
    { now: "2026-03-01T14:59:59.999Z", expected: false },
    { now: "2026-03-01T15:00:00.000Z", expected: true },
    { now: "2026-03-02T00:00:00+09:00", expected: true },
  ])("applies the publish-date boundary at $now", ({ now, expected }) => {
    expect(isPublicOnDate("2026-03-02", new Date(now))).toBe(expected);
  });
});
