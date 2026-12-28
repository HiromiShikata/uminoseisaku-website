export declare const RELAY_URL: string;
export declare const FORM_ID: string;
export declare const ENTRY_IDS: {
  readonly company: "entry.396045172";
  readonly name: "entry.1031366496";
  readonly department: "entry.1822586827";
  readonly email: "entry.1645107417";
  readonly phone: "entry.1250356884";
  readonly consultation: "entry.909754643";
};
export declare const CLOSES_AT_MS: number;
export declare const REQUEST_TIMEOUT_MS: number;
export declare const INPUT_ERROR_MESSAGE: string;
export declare const SEND_ERROR_MESSAGE: string;

export interface ApplicationInput {
  company: string;
  name: string;
  department: string;
  email: string;
  phone: string;
  consultation: string;
}

export type ApplicationFields = Record<string, string>;

export declare function isApplicationClosed(nowMs: number): boolean;
export declare function buildFormFields(input: ApplicationInput): ApplicationFields;
export declare function readRelayOutcome(response: Response): Promise<void>;
export declare function postApplication(
  fields: ApplicationFields,
  fetchImpl: typeof fetch,
  signal?: AbortSignal,
): Promise<void>;
export declare function createSubmitHandler(options: {
  readInput: () => ApplicationInput;
  errorElement: HTMLElement;
  button: HTMLButtonElement;
  fetchImpl: typeof fetch;
  onAccepted: () => void;
  onClosed: () => void;
  nowMs: () => number;
}): (event: { preventDefault(): void }) => Promise<void>;
