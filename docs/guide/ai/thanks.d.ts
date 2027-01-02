export declare const THANKS_DOWNLOAD_DELAY_MS: number;
export declare const SURVEY_OPTIONS: readonly string[];
export declare function readLeadSession(
  storage: { getItem(key: string): string | null } | null | undefined,
): Record<string, any> | null;
export declare function postConsultationSlots(
  fetchImpl: typeof fetch,
): Promise<any>;
export declare function postConsultationBooking(
  options: { fetchImpl: typeof fetch; session: Record<string, string> },
  slot: { start: string; end: string },
): Promise<any>;
export declare function createSurveyChangeHandler(
  options: Record<string, any>,
): (change: {
  option: string;
  checked: boolean;
  selectedOptions: string[];
}) => Promise<void>;
export declare function renderBookingResult(
  options: Record<string, any>,
): Promise<void>;
export declare function startDownloadCountdown(
  options: Record<string, any>,
): void;
export declare function initThanksPage(options: Record<string, any>): void;
