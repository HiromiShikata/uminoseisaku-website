export const BookedView = () => (
  <section
    id="booked-view"
    data-testid="booking-completion"
    hidden
    aria-live="polite"
  >
    <h1 id="booked-title">面接を予約しました</h1>
    <img
      id="booked-photo"
      className="booked-photo"
      src=""
      alt=""
      width="200"
      height="200"
    />
    <p id="booked-when" className="booked-when" />
    <p id="booked-invite">
      招待メールを <span id="booked-email" /> に送りました。
    </p>
    <p>
      <a id="booked-meet" href="#" rel="noopener">
        Google Meet を開く
      </a>
    </p>
    <p id="booked-meet-pending" hidden>
      リンクは招待のメールに届きます。
    </p>
    <p id="booked-benefit" className="booked-benefit" hidden />
  </section>
);
