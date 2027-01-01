import applicants from "../features/expo2027-booking/applicants.json";
import aiShainApplicants from "../data/ai-shain-applicants.json";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

describe("Expo 2027 booking applicants", () => {
  it("exposes only the fields used by the booking page", () => {
    const expectedKeys = ["catch", "monthlyFeeYen", "name", "role", "slug"];

    for (const applicant of applicants) {
      expect(Object.keys(applicant).sort()).toEqual(expectedKeys);
    }
  });

  it("agrees with the ai-shain applicant data on slug, role, name, catch and monthly fee, in the same order", () => {
    const projected = aiShainApplicants.map(
      ({ slug, role, name, catch: catchPhrase, monthlyFeeYen }) => ({
        slug,
        role,
        name,
        catch: catchPhrase,
        monthlyFeeYen,
      }),
    );

    expect(applicants).toEqual(projected);
  });

  it("has a portrait photo file named by slug for every applicant", () => {
    for (const applicant of applicants) {
      const photoPath = resolve(
        dirname(fileURLToPath(import.meta.url)),
        "../features/expo2027-booking/photos",
        `${applicant.slug}.webp`,
      );
      expect(existsSync(photoPath), photoPath).toBe(true);
    }
  });
});
