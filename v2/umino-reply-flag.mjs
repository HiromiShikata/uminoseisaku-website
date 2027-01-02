import { readFileSync } from "node:fs";

export const uminoReplyPublishedCommittedValue = false;

export const uminoReplyPublishedEnabled = (
  override = process.env.UMINO_REPLY_PUBLISHED,
) => {
  if (override === undefined || override === "") {
    return uminoReplyPublishedCommittedValue;
  }
  return override === "1";
};

const committedUminoReplySettings = {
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

// UMINO_REPLY_SETTINGS_FIXTURE points at a JSON file with the same shape. It is set only by the CI job that checks the published page, never by the production workflow.
export const uminoReplySettings = process.env.UMINO_REPLY_SETTINGS_FIXTURE
  ? JSON.parse(readFileSync(process.env.UMINO_REPLY_SETTINGS_FIXTURE, "utf8"))
  : committedUminoReplySettings;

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
