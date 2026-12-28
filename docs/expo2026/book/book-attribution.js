import { CLOSES_AT_MS, isApplicationClosed } from "../expo-form.js";
import { readIdentity } from "../ga.js";

export const CARD_OWNER_SLUGS = Object.freeze([
  "shikata",
  "kotegawa",
  "mangyo",
  "matsuo",
  "hirose",
  "ishii",
  "kawamata",
  "sato",
  "emi",
  "hamamoto",
  "hattori",
  "ryu",
  "motoba",
  "takaishi",
  "takeda",
]);

export const NO_CARD_OWNER = "none";
export const UNKNOWN_CARD_OWNER = "unknown";
export const VISIT_FORM_RESPONSE_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSd2BOJh8ERcrSzj1p8dLRMNYmXD9VT9rJ6ID_4iRRMPx-_3AQ/formResponse";
export const VISIT_EVENT = "card_qr_open";
export const VISIT_ENTRY_IDS = Object.freeze({
  event: "entry.326248352",
  cardOwner: "entry.1100877846",
  pageUrl: "entry.1692124783",
  occurredAt: "entry.1168381525",
});
export function resolveCardOwner(search) {
  const params = new URLSearchParams(search);
  if (!params.has("r")) {
    return NO_CARD_OWNER;
  }
  const value = params.get("r");
  return CARD_OWNER_SLUGS.includes(value) ? value : UNKNOWN_CARD_OWNER;
}

export function buildVisitBody(cardOwner, pageUrl, occurredAtIso) {
  const params = new URLSearchParams();
  params.set(VISIT_ENTRY_IDS.event, VISIT_EVENT);
  params.set(VISIT_ENTRY_IDS.cardOwner, cardOwner);
  params.set(VISIT_ENTRY_IDS.pageUrl, pageUrl);
  params.set(VISIT_ENTRY_IDS.occurredAt, occurredAtIso);
  return params.toString();
}

export function isTicketOfferOpen(nowMs) {
  return !isApplicationClosed(nowMs);
}

export { CLOSES_AT_MS };

export function buildPageState({ search, nowMs, pageUrl, occurredAtIso }) {
  const cardOwner = resolveCardOwner(search);
  const identity = readIdentity(search);
  return {
    cardOwner,
    identity,
    offerOpen: isTicketOfferOpen(nowMs),
    visitBody: buildVisitBody(cardOwner, pageUrl, occurredAtIso),
  };
}
