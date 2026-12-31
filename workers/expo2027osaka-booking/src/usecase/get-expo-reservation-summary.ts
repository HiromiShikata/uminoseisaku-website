import type { BookingDependencies } from "./booking-dependencies.ts";

export type ExpoReservationSummary = {
  count: number;
  limit: number;
  roles: Record<string, number>;
  generatedAtIso: string;
};

export const getExpoReservationSummary = (
  deps: BookingDependencies,
): ExpoReservationSummary => {
  const slugs = deps.store.listBenefitApplicantSlugs();
  const roles: Record<string, number> = {};
  for (const slug of slugs) {
    const role = deps.applicants.find((applicant) => applicant.slug === slug)?.role ?? "";
    roles[role] = (roles[role] ?? 0) + 1;
  }
  return {
    count: slugs.length,
    limit: deps.config.benefitLimit,
    roles,
    generatedAtIso: new Date(deps.clock.nowEpochMilliseconds()).toISOString(),
  };
};
