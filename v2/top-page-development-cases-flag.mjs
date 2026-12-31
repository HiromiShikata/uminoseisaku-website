export const topPageDevelopmentCasesCommittedValue = true;

export const topPageDevelopmentCasesEnabled = (
  override = process.env.TOP_PAGE_DEVELOPMENT_CASES_ENABLED,
) => {
  if (override === undefined || override === "")
    return topPageDevelopmentCasesCommittedValue;
  return override === "1";
};
