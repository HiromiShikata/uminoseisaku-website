import type { Identity } from "../ga.js";
export declare const CARD_OWNER_SLUGS: readonly [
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
];
export declare const NO_CARD_OWNER: "none";
export declare const UNKNOWN_CARD_OWNER: "unknown";
export declare const VISIT_FORM_RESPONSE_URL: string;
export declare const VISIT_EVENT: "card_qr_open";
export declare const VISIT_ENTRY_IDS: {
  readonly event: string;
  readonly cardOwner: string;
  readonly pageUrl: string;
  readonly occurredAt: string;
};
export declare const CLOSES_AT_MS: number;

export type CardOwner = (typeof CARD_OWNER_SLUGS)[number] | "none" | "unknown";

export declare function resolveCardOwner(search: string): CardOwner;
export declare function buildVisitBody(
  cardOwner: CardOwner,
  pageUrl: string,
  occurredAtIso: string,
): string;
export declare function isTicketOfferOpen(nowMs: number): boolean;

export interface PageState {
  readonly cardOwner: CardOwner;
  readonly identity: Identity;
  readonly offerOpen: boolean;
  readonly visitBody: string;
}

export declare function buildPageState(input: {
  search: string;
  nowMs: number;
  pageUrl: string;
  occurredAtIso: string;
}): PageState;
