import { useEffect, useRef } from "react";
import { ApplicantGrid } from "./ApplicantGrid";
import { BookedView } from "./BookedView";
import { FallbackView } from "./FallbackView";
import { NoTicketView } from "./NoTicketView";
import { ReservationForm } from "./ReservationForm";
import { SelectedApplicantPanel } from "./SelectedApplicantPanel";
import { SlotPicker } from "./SlotPicker";
import type { Applicant, ApplicantPhoto } from "../types";
import { runBookingApp } from "../booking-app";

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
  const root = useRef<HTMLElement>(null);
  useEffect(
    () => runBookingApp(root.current, applicants, photos),
    [applicants, photos],
  );
  return (
    <main
      ref={root}
      className="book"
      data-api-base={apiBase}
      data-fallback-url={fallbackUrl}
    >
      <section id="booking-flow" hidden>
        <header className="book-head">
          <h1>どの応募者と面接しますか。</h1>
          <p
            id="benefit-lead"
            className="book-lead"
            data-testid="guidance-sentence"
          >
            会場でのご予約は、事例としてのご紹介への同意で最初の3か月が半額。先着10社。
          </p>
        </header>
        <p className="fee-notice" data-testid="fee-notice">
          表示の月額料金はすべて（税抜）です。
        </p>
        <ApplicantGrid applicants={applicants} photos={photos} />
        <SelectedApplicantPanel applicant={null} photo="" />
        <SlotPicker />
        <ReservationForm />
        <p className="small-print">
          AI社員は架空のキャラクターで、実際の処理はAIと人間のハイブリッドで行います。30分、オンラインで、当社の担当がお話しします。
        </p>
      </section>
      <BookedView />
      <NoTicketView />
      <FallbackView />
      <p id="notice" className="notice" role="status" hidden />
    </main>
  );
};

export default BookingApp;
