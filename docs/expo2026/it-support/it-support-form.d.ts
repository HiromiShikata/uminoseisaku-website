export declare const RELAY_URL: string;
export declare const FORM_ID: string;
export declare const ENTRY_IDS: {
  readonly company: "entry.2006318402";
  readonly name: "entry.1608491366";
  readonly email: "entry.379671823";
  readonly phone: "entry.1469897948";
  readonly consultation: "entry.1353925468";
};
export declare const CLOSES_AT_MS: number;
export declare const REQUEST_TIMEOUT_MS: number;
export declare const INPUT_ERROR_MESSAGE: string;
export declare const SEND_ERROR_MESSAGE: string;

export interface ItSupportInput {
  company: string;
  name: string;
  email: string;
  phone: string;
  consultation: string;
}

export type ItSupportFields = Record<string, string>;

export declare function isApplicationClosed(nowMs: number): boolean;
export declare function applyClosedState(elements: {
  form: { hidden: boolean };
  thanks: { hidden: boolean };
  closed: { hidden: boolean; scrollIntoView?: (options: ScrollIntoViewOptions) => void };
}): void;
export declare function buildFormFields(input: ItSupportInput): ItSupportFields;
export declare function readRelayOutcome(response: Response): Promise<void>;
export declare function postApplication(
  fields: ItSupportFields,
  fetchImpl: typeof fetch,
  signal?: AbortSignal,
): Promise<void>;
export declare function createSubmitHandler(options: {
  readInput: () => ItSupportInput;
  errorElement: HTMLElement;
  button: HTMLButtonElement;
  fetchImpl: typeof fetch;
  onAccepted: () => void;
  onClosed: () => void;
  nowMs: () => number;
}): (event: { preventDefault(): void }) => Promise<void>;
