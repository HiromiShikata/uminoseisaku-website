import type { LeadSession } from "./lead-form.js";
export declare const THANKS_DOWNLOAD_DELAY_MS: 60000;
export declare const SURVEY_OPTIONS: readonly string[];
export declare function readLeadSession(storage: { getItem(key: string): string | null } | null | undefined): LeadSession | null;
export declare function buildSurveyFields(options: { option: string; checked: boolean; selectedOptions: readonly string[]; clickedAt: string; pageUrl: string; search: string; sessionId: string; session: LeadSession | null }): Record<string, string>;
export declare function createSurveyChangeHandler(options: { fetchImpl: typeof fetch; clock: () => Date; sessionId: string; session: LeadSession | null; pageUrl: string; search: string }): (change: { option: string; checked: boolean; selectedOptions: readonly string[] }) => Promise<void>;
export declare function startDownloadCountdown(options: { slot: HTMLElement; webLink: HTMLAnchorElement; delayMs?: number; schedule?: (callback: () => void, delayMs: number) => unknown }): void;
export declare function initThanksPage(options: { document: Document; storage: { getItem(key: string): string | null } | null | undefined; fetchImpl: typeof fetch; clock: () => Date; search: string; pageUrl: string; cryptoImpl?: { randomUUID?: () => string }; schedule?: (callback: () => void, delayMs: number) => unknown }): void;
