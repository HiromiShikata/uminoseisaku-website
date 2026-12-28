declare global {
  interface Window {
    [key: string]: unknown;
  }
}

export declare const FORM_ID: string;
export declare const RELAY_URL: string;
export declare const ENTRY_IDS: {
  readonly company: "entry.1543122455";
  readonly name: "entry.1130678986";
  readonly title: "entry.980930095";
  readonly email: "entry.1860007695";
  readonly employees: "entry.709612129";
  readonly pain: "entry.1794049907";
  readonly consent: "entry.944390555";
  readonly utm_source: "entry.580280898";
  readonly utm_medium: "entry.1958433839";
  readonly utm_campaign: "entry.2024965192";
  readonly utm_content: "entry.1118794705";
  readonly page_url: "entry.37262755";
  readonly record_type: "entry.233429590";
  readonly session_id: "entry.1120563928";
  readonly survey_option: "entry.615085078";
  readonly survey_checked: "entry.1531026495";
  readonly survey_selected_all: "entry.336792154";
  readonly clicked_at: "entry.2016522068";
};
export declare const CONSENT_VALUE: string;
export declare const LEAD_RECORD_TYPE: string;
export declare const SURVEY_RECORD_TYPE: string;
export declare const SESSION_STORAGE_KEY: string;
export declare const THANKS_PATH: string;
export declare const SUPPORT_EMAIL: string;
export interface LeadFormInput { company: string; name: string; title: string; email: string; employees: string; pain: string; consent: boolean; }
export interface LeadSession { sessionId: string; company: string; name: string; title: string; email: string; utm: Record<"utm_source" | "utm_medium" | "utm_campaign" | "utm_content", string | null>; }
export type LeadFields = Record<string, string>;
export declare function parseUtm(search: string): LeadSession["utm"];
export declare function createSessionId(cryptoImpl?: { randomUUID?: () => string }): string;
export type LeadSessionStorage = Pick<LeadSession, "sessionId"> & Partial<Omit<LeadSession, "sessionId">>;
export declare function storeLeadSession(storage: { setItem(key: string, value: string): void }, session: LeadSessionStorage): void;
export declare function getSessionStorage(win: { sessionStorage?: Storage }): Storage | null;
export declare function buildLeadFields(form: LeadFormInput, pageUrl: string, search: string, sessionId: string): LeadFields;
export declare function readRelayOutcome(response: Response): Promise<void>;
export declare function postLead(fields: LeadFields, fetchImpl: typeof fetch): Promise<void>;
export declare function createSubmitHandler(options: { form: HTMLFormElement; errorElement: HTMLElement; button: HTMLButtonElement; fetchImpl: typeof fetch; location: { origin: string; pathname: string; search: string; assign(url: string): void }; storage: { setItem(key: string, value: string): void } | null | undefined; cryptoImpl?: { randomUUID?: () => string }; }): (event: { preventDefault(): void }) => Promise<void>;
