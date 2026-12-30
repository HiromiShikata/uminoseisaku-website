import applicants from "../data/ai-shain-applicants.json";
import {
  benefitHeadlineFor,
  formatCountdown,
  priceLinesFor,
  type BenefitStatus,
} from "../lib/expo2027-booking";

export type Expo2027BookingPreviewProps = {
  benefitStatus: BenefitStatus;
  remainingSeconds: number;
  caseStudyConsent: boolean;
  applicantSlug: string;
};

export const Expo2027BookingPreview = ({
  benefitStatus,
  remainingSeconds,
  caseStudyConsent,
  applicantSlug,
}: Expo2027BookingPreviewProps) => {
  const applicant =
    applicants.find((person) => person.slug === applicantSlug) ?? applicants[0];
  const headline = benefitHeadlineFor(benefitStatus);
  const benefitOpen = benefitStatus === "open";
  const consent = benefitOpen && caseStudyConsent;
  const priceLines = priceLinesFor({
    monthlyFeeYen: applicant.monthlyFeeYen,
    caseStudyConsent: consent,
  });

  return (
    <div className="expo2027-book-page">
      {(benefitOpen || headline !== null) && (
        <div className="benefit-bar" data-testid="countdown-bar">
          <p className="benefit-bar-text">
            {benefitOpen ? (
              <>
                <span className="benefit-bar-label">半額の受付</span>
                <span className="benefit-bar-time">
                  あと {formatCountdown(remainingSeconds)}
                </span>
              </>
            ) : (
              headline
            )}
          </p>
        </div>
      )}
      <section
        className="selected-panel"
        data-testid="selected-applicant-panel"
      >
        <img
          src={`/ai-shain/${applicant.slug}.webp`}
          alt=""
          width={200}
          height={200}
        />
        <div className="selected-body">
          <p className="applicant-role">{applicant.role}</p>
          <p className="applicant-name">{applicant.name}</p>
          <p className="applicant-pitch" data-testid="applicant-pitch">
            {applicant.catch}
          </p>
        </div>
      </section>
      <div className="price-line">
        {priceLines.map((line) => (
          <span key={line} data-testid="price-line">
            {line}
          </span>
        ))}
      </div>
    </div>
  );
};
