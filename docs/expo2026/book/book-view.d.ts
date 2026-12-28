import type { PageState } from "./book-attribution.js";

export interface PageView {
  readonly ticketOpen: { hidden: boolean };
  readonly ticketClosed: { hidden: boolean };
}

export declare function applyPageState(state: PageState, view: PageView): void;
