declare global {
  interface Window {
    [key: string]: unknown;
  }
}

export declare const FORM_ID: string;
export declare const RELAY_URL: string;
export declare const SLOTS_STORAGE_KEY: string;
export declare const SESSION_STORAGE_KEY: string;
export declare const ENTRY_IDS: Record<string, string>;
export declare function parseUtm(search: string): Record<string, string | null>;
export declare function createSessionId(cryptoImpl?: {
  randomUUID?: () => string;
}): string;
export declare function storeLeadSession(
  storage: { setItem(key: string, value: string): void },
  session: Record<string, unknown>,
): void;
export declare function getSessionStorage(win: {
  sessionStorage?: Storage;
}): Storage | null;
export declare function buildLeadFields(
  form: { company: string; name: string; email: string; consent: boolean },
  pageUrl: string,
  search: string,
  sessionId: string,
): Record<string, string>;
export declare function postLead(
  fields: Record<string, string>,
  fetchImpl: typeof fetch,
): Promise<string | null>;
export declare function prefetchConsultationSlots(
  fetchImpl: typeof fetch,
  storage: { setItem(key: string, value: string): void },
): Promise<unknown>;
export declare function createSubmitHandler(
  options: Record<string, unknown>,
): (event: { preventDefault(): void }) => Promise<void>;
