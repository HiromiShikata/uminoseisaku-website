import type { Applicant } from "../types";

export type BookingReservation = {
  startsAt: string;
  applicantSlug: string;
  meetUrl: string | null;
  benefitApplied: boolean;
  benefitReason?:
    | "no-consent"
    | "window-expired"
    | "seats-full"
    | "company-already-used"
    | null;
  invitedEmail?: string | null;
};

export const BookedView = ({
  reservation,
  applicant,
  photo,
  when,
  benefitMessage,
}: {
  reservation: BookingReservation | null;
  applicant: Applicant | null;
  photo: string;
  when: string;
  benefitMessage: string;
}) => (
  <section
    id="booked-view"
    data-testid="booking-completion"
    hidden={reservation === null}
    aria-live="polite"
  >
    <h1 id="booked-title">{applicant?.name ?? ""}との面接を予約しました</h1>
    <img
      id="booked-photo"
      className="booked-photo"
      src={photo}
      alt=""
      width="200"
      height="200"
    />
    <p id="booked-when" className="booked-when">
      {when}
    </p>
    <p id="booked-invite" hidden={!reservation?.invitedEmail}>
      招待メールを{" "}
      <span id="booked-email">{reservation?.invitedEmail ?? ""}</span>{" "}
      に送りました。
    </p>
    <p>
      <a
        id="booked-meet"
        href={reservation?.meetUrl ?? "#"}
        rel="noopener"
        hidden={reservation?.meetUrl === null}
      >
        Google Meet を開く
      </a>
    </p>
    <p id="booked-meet-pending" hidden={reservation?.meetUrl !== null}>
      リンクは招待のメールに届きます。
    </p>
    <p
      id="booked-benefit"
      className="booked-benefit"
      hidden={reservation === null}
    >
      {benefitMessage}
    </p>
  </section>
);
