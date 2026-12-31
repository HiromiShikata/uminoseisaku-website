import { useInterviewBooking } from "./adapter/repository/useInterviewBooking";
import { BookingApp } from "./components/BookingApp";
import type { Applicant, ApplicantPhoto } from "./types";

export type BookingPageProps = {
  applicants: Applicant[];
  photos: ApplicantPhoto;
  apiBase: string;
  fallbackUrl: string;
};

export const BookingPage = ({
  applicants,
  photos,
  apiBase,
  fallbackUrl,
}: BookingPageProps) => (
  <BookingApp
    applicants={applicants}
    photos={photos}
    fallbackUrl={fallbackUrl}
    {...useInterviewBooking({ applicants, apiBase })}
  />
);

export default BookingPage;
