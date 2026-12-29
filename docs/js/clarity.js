import { isQueryExcludedPath } from "./ga4.js";

export const CLARITY_PROJECT_ID = "zzocpq5hlv";

export function startClarity(doc) {
  if (isQueryExcludedPath(doc.location?.pathname ?? "")) return;
  const parent = doc.head || doc.body;
  if (!parent || parent.querySelector('script[src*="clarity.ms/tag/"]')) return;

  const script = doc.createElement("script");
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${CLARITY_PROJECT_ID}`;
  parent.append(script);
}
