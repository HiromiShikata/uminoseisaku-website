import type { Applicant, ApplicantPhoto } from "../types";

export const ApplicantGrid = ({
  applicants,
  photos,
  selectedSlug,
  onSelect,
}: {
  applicants: Applicant[];
  photos: ApplicantPhoto;
  selectedSlug: string | null;
  onSelect: (slug: string) => void;
}) => (
  <ol className="applicant-grid" id="applicant-grid">
    {applicants.map((person) => (
      <li key={person.slug}>
        <button
          type="button"
          className="applicant-card"
          data-testid="applicant-card"
          data-slug={person.slug}
          data-role={person.role}
          data-name={person.name}
          data-catch={person.catch}
          data-monthly-fee={person.monthlyFeeYen}
          aria-pressed={person.slug === selectedSlug}
          onClick={() => onSelect(person.slug)}
        >
          <img
            src={photos[person.slug]}
            alt=""
            width="200"
            height="200"
            loading="lazy"
          />
          <span className="applicant-role">{person.role}</span>
          <span className="applicant-name">{person.name}</span>
          <span className="applicant-pitch" data-testid="applicant-pitch">
            {person.catch}
          </span>
          <span className="applicant-fee">
            月額 {person.monthlyFeeYen.toLocaleString("ja-JP")}円
          </span>
          <span className="applicant-half-fee" hidden>
            半額 {Math.round(person.monthlyFeeYen / 2).toLocaleString("ja-JP")}
            円
          </span>
        </button>
      </li>
    ))}
  </ol>
);
