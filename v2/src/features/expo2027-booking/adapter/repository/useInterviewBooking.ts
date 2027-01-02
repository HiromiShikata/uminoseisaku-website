import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  groupSlotsByJapanDate,
  priceLinesFor,
  type BenefitStatus,
} from "../../../../lib/expo2027-booking";
import type { Applicant, ApplicantPhoto } from "../../types";
import type { BookingReservation } from "../../components/BookedView";

type TicketResponse = {
  benefitStatus: BenefitStatus;
  benefitRemainingSeconds: number;
  reservation: BookingReservation | null;
};
type SlotsResponse = { interviewMinutes: number; slotStartsIso: string[]; aiInterviewEnabled: boolean; aiSlotStartsIso: string[] };
type ErrorResponse = { error?: string };
type BookingView = "flow" | "booked" | "fallback" | "no-ticket";

export type InterviewBookingState = {
  view: BookingView;
  selectedSlug: string | null;
  selectedStartsAt: string | null;
  benefitStatus: BenefitStatus;
  benefitRemainingSeconds: number;
  slotStartsIso: string[];
  aiInterviewEnabled: boolean;
  aiSlotStartsIso: string[];
  interviewKind: "ai" | "human";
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
  onInterviewKindChange: (kind: "ai" | "human") => void;
  onShowAllDays: () => void;
  onConsentChange: (consent: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export const useInterviewBooking = ({
  applicants,
  apiBase,
}: {
  applicants: Applicant[];
  apiBase: string;
}): InterviewBookingState => {
  const [view, setView] = useState<BookingView>("no-ticket");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [selectedStartsAt, setSelectedStartsAt] = useState<string | null>(null);
  const [benefitStatus, setBenefitStatus] = useState<BenefitStatus>("invalid");
  const [benefitRemainingSeconds, setBenefitRemainingSeconds] = useState(0);
  const [slotStartsIso, setSlotStartsIso] = useState<string[]>([]);
  const [aiSlotStartsIso, setAiSlotStartsIso] = useState<string[]>([]);
  const [aiInterviewEnabled, setAiInterviewEnabled] = useState(false);
  const [interviewKind, setInterviewKind] = useState<"ai" | "human">("human");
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
  const requestJson = async <T>(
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
  const reloadSlots = async () => {
    const slotResult = await requestJson<SlotsResponse>("/api/interview-slots");
    setSlotStartsIso(slotResult.body.slotStartsIso);
    setAiSlotStartsIso(slotResult.body.aiSlotStartsIso);
    setAiInterviewEnabled(slotResult.body.aiInterviewEnabled);
    if (slotResult.body.aiInterviewEnabled) setInterviewKind("ai");
  };

  useEffect(() => {
    if (benefitStatus !== "open") return;
    const timer = window.setInterval(
      () => setBenefitRemainingSeconds((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [benefitStatus]);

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
      setBenefitRemainingSeconds(status.body.benefitRemainingSeconds);
      if (status.body.reservation) {
        setBenefitStatus("invalid");
        setBenefitRemainingSeconds(0);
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
      setSlotStartsIso(slotResult.body.slotStartsIso);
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
              benefitStatus === "open" &&
              benefitRemainingSeconds > 0 &&
              data.get("caseStudyConsent") === "on",
            interviewKind: aiInterviewEnabled ? interviewKind : "human",
          }),
        },
      );
      if (result.status === 200) {
        setBenefitStatus("invalid");
        setBenefitRemainingSeconds(0);
        setReservation((await result.json()) as BookingReservation);
        setView("booked");
        return;
      }
      if (result.status === 403) {
        showFallback();
        return;
      }
      const body = (await result.json()) as ErrorResponse;
      if (calendarAuthFailure({ status: result.status, body })) {
        showFallback();
        return;
      }
      if (result.status === 409) {
        setError(
          body.error === "daily-limit-reached"
            ? "その日の予約は上限に達しました。別の日を選んでください。"
            : "その時間は埋まりました。別の日時を選んでください。",
        );
        try {
          await reloadSlots();
        } catch (error) {
          console.error(error);
        }
        return;
      }
      setError("予約できませんでした。少し後に、もう一度お試しください。");
    } catch (error) {
      console.error(error);
      setError("予約できませんでした。少し後に、もう一度お試しください。");
    } finally {
      setSubmitting(false);
    }
  };

  return {
    view,
    selectedSlug,
    selectedStartsAt,
    benefitStatus,
    benefitRemainingSeconds,
    slotStartsIso,
    aiInterviewEnabled,
    aiSlotStartsIso,
    interviewKind,
    selectedDay,
    showAllDays,
    consent,
    error,
    notice,
    submitting,
    reservation,
    onApplicantSelect: selectApplicant,
    onDaySelect: (index) => {
      setSelectedDay(index);
      setSelectedStartsAt(null);
    },
    onTimeSelect: setSelectedStartsAt,
    onInterviewKindChange: (kind) => {
      setInterviewKind(kind);
      setSelectedStartsAt(null);
    },
    onShowAllDays: () => setShowAllDays(true),
    onConsentChange: setConsent,
    onSubmit: handleSubmit,
  };
};
