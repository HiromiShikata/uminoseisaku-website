import type { FormEvent } from "react";

export const ReservationForm = ({
  benefitOpen,
  consent,
  priceLines,
  error,
  submitting,
  onConsentChange,
  onSubmit,
}: {
  benefitOpen: boolean;
  consent: boolean;
  priceLines: string[];
  error: string;
  submitting: boolean;
  onConsentChange: (checked: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) => (
  <form
    id="reserve-form"
    className="reserve-form"
    noValidate
    onSubmit={onSubmit}
  >
    <label>
      <span>会社名</span>
      <input
        name="companyName"
        type="text"
        autoComplete="organization"
        maxLength={100}
        required
      />
    </label>
    <label>
      <span>氏名</span>
      <input
        name="personName"
        type="text"
        autoComplete="name"
        maxLength={50}
        required
      />
    </label>
    <label>
      <span>メールアドレス</span>
      <input
        name="email"
        type="email"
        autoComplete="email"
        maxLength={254}
        required
      />
    </label>
    <p className="purpose">
      面接のご連絡と準備に使います。選ばれた役割は、会社名とお名前を除いた件数として集計し、公表することがあります。
      <a href="/privacypolicy/">プライバシーポリシー</a>
    </p>
    <label id="consent-row" className="consent-row" hidden={!benefitOpen}>
      <input
        name="caseStudyConsent"
        type="checkbox"
        id="consent-checkbox"
        checked={consent}
        onChange={(event) => onConsentChange(event.target.checked)}
      />
      <span>事例としてのご紹介への同意で、最初の3か月を半額にする</span>
    </label>
    <p id="consent-disclosure" className="disclosure" hidden={!benefitOpen}>
      紹介するのは、会社名、任せた役割、使う前と後の変化、ご感想です。公開の前に内容をお確かめいただきます。
    </p>
    <div
      id="price-line"
      className="price-line"
      hidden={priceLines.length === 0}
    >
      {priceLines.map((line) => (
        <span key={line} data-testid="price-line">
          {line}
        </span>
      ))}
    </div>
    <p
      id="form-error"
      className="form-error"
      role="alert"
      hidden={error.length === 0}
    >
      {error}
    </p>
    <button
      type="submit"
      className="reserve-button"
      id="reserve-button"
      disabled={submitting}
    >
      面接を予約する
    </button>
  </form>
);
