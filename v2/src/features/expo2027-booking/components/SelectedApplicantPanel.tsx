import type { Applicant } from "../types";

export const SelectedApplicantPanel = ({
  applicant,
  photo,
}: {
  applicant: Applicant | null;
  photo: string;
}) => (
  <section
    id="selected-applicant-panel"
    className="selected-panel"
    data-testid="selected-applicant-panel"
    hidden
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
      />
      <p
        className="applicant-fee"
        id="selected-half"
        data-testid="selected-half-fee"
      />
    </div>
    <button
      type="button"
      id="change-applicant"
      className="change-applicant"
      data-testid="change-applicant"
    >
      変更
    </button>
  </section>
);
