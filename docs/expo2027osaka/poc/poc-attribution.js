import {
  buildPageViewConfig,
  readIdentity,
  sanitizeIdentity,
} from "../../expo2026/ga.js";
import {
  buildVisitBody,
  NO_CARD_OWNER,
  UNKNOWN_CARD_OWNER,
} from "../../expo2026/book/book-attribution.js";

export const POC_CLOSES_AT_MS = Date.UTC(2027, 0, 21, 8, 0, 0);
export const POC_CAMPAIGN_NAME = "aiagent-expo-2027-osaka";

export function buildPocPageViewConfig(pageUrl, identity) {
  const config = buildPageViewConfig(pageUrl, identity);
  const url = new URL(config.page_location);
  url.searchParams.set("utm_campaign", POC_CAMPAIGN_NAME);
  return { ...config, page_location: url.toString() };
}

export function resolveCard(search) {
  const params = new URLSearchParams(search);
  if (!params.has("card")) {
    return NO_CARD_OWNER;
  }
  return sanitizeIdentity(params.get("card")) ?? UNKNOWN_CARD_OWNER;
}

export function buildPocPageState({ search, nowMs, pageUrl, occurredAtIso }) {
  const card = resolveCard(search);
  return {
    card,
    identity: readIdentity(search),
    visitBody: buildVisitBody(card, pageUrl, occurredAtIso),
    state: { card, offerOpen: nowMs < POC_CLOSES_AT_MS },
  };
}
