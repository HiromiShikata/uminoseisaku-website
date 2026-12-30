export const ReservationForm = () => (
  <form id="reserve-form" className="reserve-form" noValidate>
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
      面接のご連絡と準備に使います。
      <a href="/privacypolicy/">プライバシーポリシー</a>
    </p>
    <label id="consent-row" className="consent-row" hidden>
      <input name="caseStudyConsent" type="checkbox" id="consent-checkbox" />
      <span>事例としてのご紹介への同意で、最初の3か月を半額にする</span>
    </label>
    <p id="consent-disclosure" className="disclosure" hidden>
      紹介するのは、会社名、任せた役割、使う前と後の変化、ご感想です。公開の前に内容をお確かめいただきます。
    </p>
    <div id="price-line" className="price-line" hidden />
    <p id="form-error" className="form-error" role="alert" hidden />
    <button type="submit" className="reserve-button" id="reserve-button">
      面接を予約する
    </button>
  </form>
);
