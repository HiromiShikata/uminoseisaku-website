export const uminoReplyPublishedCommittedValue = false;

export const uminoReplyPublishedEnabled = (
  override = process.env.UMINO_REPLY_PUBLISHED,
) => {
  if (override === undefined || override === "") {
    return uminoReplyPublishedCommittedValue;
  }
  return override === "1";
};

export const uminoReplySettings = {
  plan: {
    name: "",
    monthlyPriceTaxIncluded: "",
    includedCallVolume: "",
    overageCharge: "",
  },
  applicationUrl: "",
  termsUrl: "",
  privacyPolicyUrl: "",
  commercialTransactionsUrl: "",
};

export const uminoReplySettingsMissingFields = (
  settings = uminoReplySettings,
) =>
  Object.entries({
    "plan.name": settings.plan.name,
    "plan.monthlyPriceTaxIncluded": settings.plan.monthlyPriceTaxIncluded,
    "plan.includedCallVolume": settings.plan.includedCallVolume,
    "plan.overageCharge": settings.plan.overageCharge,
    applicationUrl: settings.applicationUrl,
    termsUrl: settings.termsUrl,
    privacyPolicyUrl: settings.privacyPolicyUrl,
    commercialTransactionsUrl: settings.commercialTransactionsUrl,
  })
    .filter(([, value]) => typeof value !== "string" || value.trim() === "")
    .map(([name]) => name);

export const assertUminoReplySettingsComplete = (
  settings = uminoReplySettings,
) => {
  const missing = uminoReplySettingsMissingFields(settings);
  if (missing.length > 0) {
    throw new Error(
      `umino-reply is published but these settings are empty: ${missing.join(", ")}`,
    );
  }
};
