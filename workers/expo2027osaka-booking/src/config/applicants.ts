import applicantsJson from "../../../../v2/src/features/expo2027-booking/applicants.json";
import type { ApplicantRole } from "../usecase/booking-dependencies.ts";

type ApplicantJsonEntry = { slug: string; role: string; name: string };

export const applicantRoles: ApplicantRole[] = (applicantsJson as ApplicantJsonEntry[]).map(
  (entry) => ({ slug: entry.slug, role: entry.role, name: entry.name }),
);
