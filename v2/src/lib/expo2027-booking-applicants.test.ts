import applicants from "../features/expo2027-booking/applicants.json";
import { describe, expect, it } from "vitest";

describe("Expo 2027 booking applicants", () => {
  it("exposes only the fields used by the booking page", () => {
    const expectedKeys = ["catch", "monthlyFeeYen", "name", "role", "slug"];

    for (const applicant of applicants) {
      expect(Object.keys(applicant).sort()).toEqual(expectedKeys);
    }
  });
});
