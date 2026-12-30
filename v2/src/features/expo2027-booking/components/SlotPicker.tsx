export const SlotPicker = () => (
  <section
    className="slot-picker"
    data-testid="date-time-section"
    id="date-time-section"
    aria-labelledby="slot-title"
  >
    <h2 id="slot-title">日時</h2>
    <p id="slot-empty" className="slot-empty" hidden>
      空きがありません。
    </p>
    <div id="slot-days" className="slot-days" />
    <button type="button" id="more-days" className="more-days" hidden>
      ほかの日を見る
    </button>
    <div id="slot-times" className="slot-times" />
  </section>
);
