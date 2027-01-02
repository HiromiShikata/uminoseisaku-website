import {
  formatCountdown,
  formatJapanDateTime,
  groupSlotsByJapanDate,
  benefitHeadlineFor,
  regularBookingMessageFor,
  priceLinesFor,
  type BenefitNotAppliedReason,
  type BenefitStatus,
} from "../../../lib/expo2027-booking";
import { ApplicantGrid } from "./ApplicantGrid";
import { BookedView, type BookingReservation } from "./BookedView";
import { FallbackView } from "./FallbackView";
import { NoTicketView } from "./NoTicketView";
import { ReservationForm } from "./ReservationForm";
import { SelectedApplicantPanel } from "./SelectedApplicantPanel";
import { SlotPicker } from "./SlotPicker";
import type { Applicant, ApplicantPhoto } from "../types";

export type BookingAppProps = {
  applicants: Applicant[];
  photos: ApplicantPhoto;
  fallbackUrl: string;
  view: "flow" | "booked" | "fallback" | "no-ticket";
  selectedSlug: string | null;
  selectedStartsAt: string | null;
  benefitStatus: BenefitStatus;
  benefitRemainingSeconds: number;
  slotStartsIso: string[];
  aiInterviewEnabled?: boolean;
  aiSlotStartsIso?: string[];
  interviewKind?: "ai" | "human";
  onInterviewKindChange?: (kind: "ai" | "human") => void;
  selectedDay: number;
  showAllDays: boolean;
  consent: boolean;
  error: string;
  notice: string;
  submitting: boolean;
  reservation: BookingReservation | null;
  onApplicantSelect: (slug: string) => void;
  onDaySelect: (index: number) => void;
  onTimeSelect: (startsAtIso: string) => void;
  onShowAllDays: () => void;
  onConsentChange: (consent: boolean) => void;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
};

export const BenefitBar = ({
  status,
  remainingSeconds,
}: {
  status: BenefitStatus;
  remainingSeconds: number;
}) => {
  const open = status === "open" && remainingSeconds > 0;
  const headline = benefitHeadlineFor(
    status === "open" && remainingSeconds <= 0 ? "expired" : status,
  );
  return (
    <div
      id="benefit-bar"
      className="benefit-bar"
      data-testid="countdown-bar"
      hidden={!open && headline === null}
    >
      <p id="benefit-bar-text" className="benefit-bar-text">
        {open ? (
          <>
            <span className="benefit-bar-label">半額の受付</span>
            <span className="benefit-bar-time">
              あと{" "}
              <span id="benefit-countdown">
                {formatCountdown(remainingSeconds)}
              </span>
            </span>
          </>
        ) : (
          headline
        )}
      </p>
    </div>
  );
};

export const BookingApp = ({
  applicants,
  photos,
  fallbackUrl,
  view,
  selectedSlug,
  selectedStartsAt,
  benefitStatus,
  benefitRemainingSeconds,
  slotStartsIso,
  aiInterviewEnabled = false,
  aiSlotStartsIso = [],
  interviewKind = aiInterviewEnabled ? "ai" : "human",
  onInterviewKindChange = () => undefined,
  selectedDay,
  showAllDays,
  consent,
  error,
  notice,
  submitting,
  reservation,
  onApplicantSelect,
  onDaySelect,
  onTimeSelect,
  onShowAllDays,
  onConsentChange,
  onSubmit,
}: BookingAppProps) => {
  const selectedApplicant =
    applicants.find((applicant) => applicant.slug === selectedSlug) ?? null;
  const activeSlotStartsIso =
    aiInterviewEnabled && interviewKind === "ai"
      ? aiSlotStartsIso
      : slotStartsIso;
  const groups = groupSlotsByJapanDate(
    activeSlotStartsIso.map((startsAtIso) => ({ startsAtIso })),
  );
  const benefitOpen = benefitStatus === "open" && benefitRemainingSeconds > 0;
  const priceLines = selectedApplicant
    ? priceLinesFor({
        monthlyFeeYen: selectedApplicant.monthlyFeeYen,
        caseStudyConsent: benefitOpen && consent,
      })
    : [];
  const bookedApplicant = reservation
    ? (applicants.find(
        (applicant) => applicant.slug === reservation.applicantSlug,
      ) ?? null)
    : null;
  const bookedWhen = reservation
    ? `${formatJapanDateTime(reservation.startsAt).dateLabel} ${formatJapanDateTime(reservation.startsAt).timeLabel}（日本時間）、30分`
    : "";
  const benefitMessage = reservation?.benefitApplied
    ? "最初の3か月は半額の対象です。"
    : reservation
      ? regularBookingMessageFor({
          reason: (reservation.benefitReason ??
            null) as BenefitNotAppliedReason | null,
          monthlyFeeYen: bookedApplicant?.monthlyFeeYen ?? 0,
        })
      : "";
  return (
    <>
      <BenefitBar
        status={benefitStatus}
        remainingSeconds={benefitRemainingSeconds}
      />
      <main className="book">
        <section id="booking-flow" hidden={view !== "flow"}>
          <header className="book-head">
            <h1>どの応募者と面接しますか。</h1>
            <p
              id="benefit-lead"
              className="book-lead"
              data-testid="guidance-sentence"
              hidden={!benefitOpen}
            >
              会場でのご予約は、事例としてのご紹介への同意で最初の3か月が半額。先着10社。
            </p>
          </header>
          <p className="fee-notice" data-testid="fee-notice">
            表示の月額料金はすべて（税抜）です。
          </p>
          <ApplicantGrid
            applicants={applicants}
            photos={photos}
            selectedSlug={selectedSlug}
            benefitOpen={benefitOpen}
            onSelect={onApplicantSelect}
          />
          <SelectedApplicantPanel
            applicant={selectedApplicant}
            photo={selectedApplicant ? photos[selectedApplicant.slug] : ""}
            benefitOpen={benefitOpen}
            onChange={() =>
              document
                .getElementById("applicant-grid")
                ?.scrollIntoView({ behavior: "smooth", block: "start" })
            }
          />
          {aiInterviewEnabled && (
            <div
              className="interview-kind-choice"
              role="group"
              aria-label="面接の種類"
            >
              <button
                type="button"
                aria-pressed={interviewKind === "ai"}
                onClick={() => onInterviewKindChange("ai")}
              >
                AI社員と話す
              </button>
              <button
                type="button"
                aria-pressed={interviewKind === "human"}
                onClick={() => onInterviewKindChange("human")}
              >
                人と話す
              </button>
            </div>
          )}
          <SlotPicker
            groups={groups}
            selectedDay={selectedDay}
            selectedStartsAt={selectedStartsAt}
            onDaySelect={(index) => {
              onDaySelect(index);
            }}
            onTimeSelect={onTimeSelect}
            showAll={showAllDays}
            onShowAll={onShowAllDays}
          />
          <ReservationForm
            benefitOpen={benefitOpen}
            consent={consent}
            priceLines={priceLines}
            error={error}
            submitting={submitting}
            onConsentChange={onConsentChange}
            onSubmit={onSubmit}
          />
          <p className="small-print">
            {aiInterviewEnabled && interviewKind === "ai"
              ? "AI社員は架空のキャラクターで、実際の処理はAIと人間のハイブリッドで行います。30分、パソコンかスマートフォンのブラウザで、選んだAI社員と声で話します。"
              : "AI社員は架空のキャラクターで、実際の処理はAIと人間のハイブリッドで行います。30分、オンラインで、当社の担当がお話しします。"}
          </p>
        </section>
        <BookedView
          reservation={view === "booked" ? reservation : null}
          applicant={bookedApplicant}
          photo={bookedApplicant ? photos[bookedApplicant.slug] : ""}
          when={bookedWhen}
          benefitMessage={benefitMessage}
        />
        <NoTicketView href={fallbackUrl} visible={view === "no-ticket"} />
        <FallbackView href={fallbackUrl} visible={view === "fallback"} />
        <p id="notice" className="notice" role="status" hidden={!notice}>
          {notice}
        </p>
      </main>
    </>
  );
};

export default BookingApp;
