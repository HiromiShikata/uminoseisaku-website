import { formatYen, halfMonthlyFeeYen } from "../../../lib/expo2027-booking";
import type { Applicant } from "../types";

export const SelectedApplicantPanel = ({
  applicant,
  photo,
  benefitOpen,
  onChange,
}: {
  applicant: Applicant | null;
  photo: string;
  benefitOpen: boolean;
  onChange: () => void;
}) => (
  <section
    id="selected-applicant-panel"
    className="selected-panel"
    data-testid="selected-applicant-panel"
    hidden={applicant === null}
  >
    <img id="selected-photo" src={photo} alt="" width="200" height="200" />
    <div className="selected-body">
      <p className="applicant-role" id="selected-role">
        {applicant?.role}
      </p>
      <p className="applicant-name" id="selected-name">
        {applicant?.name}
      </p>
      <p className="applicant-pitch" id="selected-pitch">
        {applicant?.catch}
      </p>
      <p
        className="applicant-fee"
        id="selected-fee"
        data-testid="selected-monthly-fee"
      >
        {applicant ? `月額 ${formatYen(applicant.monthlyFeeYen)}（税抜）` : ""}
      </p>
      <p
        className="applicant-fee"
        id="selected-half"
        data-testid="selected-half-fee"
        hidden={!benefitOpen}
      >
        {applicant
          ? `半額 ${formatYen(halfMonthlyFeeYen(applicant.monthlyFeeYen))}（税抜）`
          : ""}
      </p>
    </div>
    <button
      type="button"
      id="change-applicant"
      className="change-applicant"
      data-testid="change-applicant"
      onClick={onChange}
    >
      変更
    </button>
  </section>
);
