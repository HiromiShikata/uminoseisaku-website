import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  benefitHeadlineFor,
  formatCountdown,
  formatJapanDateTime,
  groupSlotsByJapanDate,
  priceLinesFor,
  regularBookingMessageFor,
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

type TicketResponse = {
  benefitStatus: BenefitStatus;
  benefitRemainingSeconds: number;
  reservation: BookingReservation | null;
};
type SlotsResponse = { interviewMinutes: number; slotStartsIso: string[] };
type View = "flow" | "booked" | "fallback" | "no-ticket";
type ErrorResponse = { error?: string };

export const BenefitBar = ({
  status,
  remainingSeconds,
}: {
  status: BenefitStatus;
  remainingSeconds: number;
}) => {
  const [seconds, setSeconds] = useState(remainingSeconds);
  useEffect(() => {
    setSeconds(remainingSeconds);
    if (status !== "open") return;
    const timer = window.setInterval(
      () => setSeconds((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [remainingSeconds, status]);
  const open = status === "open" && seconds > 0;
  const headline = benefitHeadlineFor(
    status === "open" && seconds <= 0 ? "expired" : status,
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
              <span id="benefit-countdown">{formatCountdown(seconds)}</span>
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
  apiBase,
  fallbackUrl,
}: {
  applicants: Applicant[];
  photos: ApplicantPhoto;
  apiBase: string;
  fallbackUrl: string;
}) => {
  const [view, setView] = useState<View>("no-ticket");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [selectedStartsAt, setSelectedStartsAt] = useState<string | null>(null);
  const [benefitStatus, setBenefitStatus] = useState<BenefitStatus>("invalid");
  const [benefitSeconds, setBenefitSeconds] = useState(0);
  const [slots, setSlots] = useState<string[]>([]);
  const [selectedDay, setSelectedDay] = useState(0);
  const [showAllDays, setShowAllDays] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reservation, setReservation] = useState<BookingReservation | null>(
    null,
  );
  const ticket = useRef("");
  const selectedApplicant =
    applicants.find((applicant) => applicant.slug === selectedSlug) ?? null;
  const groups = useMemo(
    () => groupSlotsByJapanDate(slots.map((startsAtIso) => ({ startsAtIso }))),
    [slots],
  );
  const benefitOpen = benefitStatus === "open" && benefitSeconds > 0;
  const priceLines = selectedApplicant
    ? priceLinesFor({
        monthlyFeeYen: selectedApplicant.monthlyFeeYen,
        caseStudyConsent: benefitOpen && consent,
      })
    : [];

  const requestJson = async <T,>(
    path: string,
  ): Promise<{ status: number; body: T }> => {
    const response = await fetch(`${apiBase}${path}`);
    return { status: response.status, body: (await response.json()) as T };
  };
  const calendarAuthFailure = (result: { status: number; body: unknown }) =>
    result.status >= 502 &&
    result.status <= 503 &&
    typeof result.body === "object" &&
    result.body !== null &&
    (result.body as ErrorResponse).error === "calendar-auth-failed";
  const showFallback = () => setView("fallback");
  const selectApplicant = (slug: string) => {
    setSelectedSlug(slug);
    window.setTimeout(
      () =>
        document
          .getElementById("selected-applicant-panel")
          ?.scrollIntoView({ block: "start" }),
      0,
    );
  };

  useEffect(() => {
    ticket.current =
      new URLSearchParams(window.location.search).get("ticket") ?? "";
    if (!ticket.current) {
      setView("no-ticket");
      return;
    }
    if (!apiBase) {
      showFallback();
      return;
    }
    const load = async () => {
      const status = await requestJson<TicketResponse>(
        `/api/tickets/${encodeURIComponent(ticket.current)}`,
      );
      if (status.body.benefitStatus === "invalid") {
        showFallback();
        return;
      }
      setBenefitStatus(status.body.benefitStatus);
      setBenefitSeconds(status.body.benefitRemainingSeconds);
      if (status.body.reservation) {
        setBenefitStatus("invalid");
        setBenefitSeconds(0);
        setReservation(status.body.reservation);
        setView("booked");
        return;
      }
      setView("flow");
      const slotResult = await requestJson<SlotsResponse>(
        "/api/interview-slots",
      );
      if (calendarAuthFailure(slotResult)) {
        showFallback();
        return;
      }
      setSlots(slotResult.body.slotStartsIso);
    };
    load().catch(() =>
      setNotice("読み込めませんでした。少し後に、もう一度お試しください。"),
    );
  }, [apiBase]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!selectedSlug || !selectedStartsAt) {
      setError("応募者と日時を選んでください。");
      return;
    }
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    setSubmitting(true);
    const data = new FormData(form);
    try {
      const result = await fetch(
        `${apiBase}/api/interviews/${encodeURIComponent(ticket.current)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            applicantSlug: selectedSlug,
            startsAt: selectedStartsAt,
            companyName: String(data.get("companyName") ?? ""),
            personName: String(data.get("personName") ?? ""),
            email: String(data.get("email") ?? ""),
            caseStudyConsent:
              benefitOpen && data.get("caseStudyConsent") === "on",
          }),
        },
      );
      if (result.status === 200) {
        setBenefitStatus("invalid");
        setBenefitSeconds(0);
        setReservation((await result.json()) as BookingReservation);
        setView("booked");
        return;
      }
      if (
        result.status === 403 ||
        calendarAuthFailure({
          status: result.status,
          body: await result.json(),
        })
      ) {
        showFallback();
        return;
      }
      if (result.status === 409) {
        setError("その時間は埋まりました。別の日時を選んでください。");
        const slotResult = await requestJson<SlotsResponse>(
          "/api/interview-slots",
        );
        setSlots(slotResult.body.slotStartsIso);
        return;
      }
      setError("予約できませんでした。少し後に、もう一度お試しください。");
    } finally {
      setSubmitting(false);
    }
  };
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
      <BenefitBar status={benefitStatus} remainingSeconds={benefitSeconds} />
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
            onSelect={selectApplicant}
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
          <SlotPicker
            groups={groups}
            selectedDay={selectedDay}
            selectedStartsAt={selectedStartsAt}
            onDaySelect={(index) => {
              setSelectedDay(index);
              setSelectedStartsAt(null);
            }}
            onTimeSelect={setSelectedStartsAt}
            showAll={showAllDays}
            onShowAll={() => setShowAllDays(true)}
          />
          <ReservationForm
            benefitOpen={benefitOpen}
            consent={consent}
            priceLines={priceLines}
            error={error}
            submitting={submitting}
            onConsentChange={setConsent}
            onSubmit={handleSubmit}
          />
          <p className="small-print">
            AI社員は架空のキャラクターで、実際の処理はAIと人間のハイブリッドで行います。30分、オンラインで、当社の担当がお話しします。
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
