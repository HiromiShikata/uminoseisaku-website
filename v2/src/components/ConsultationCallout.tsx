export const advisoryServicesHref = "/#services";
export const consultationBookingHref =
  "https://calendar.app.google/ToZgJyJXy7GNN57M6";

export function ConsultationCallout() {
  return (
    <aside
      className="article-consultation"
      aria-labelledby="article-consultation-heading"
    >
      <h2 id="article-consultation-heading">顧問契約</h2>
      <ul>
        <li>
          <a
            className="button small"
            href={advisoryServicesHref}
            data-cta-id="article_advisory_services"
          >
            顧問契約の内容
          </a>
        </li>
        <li>
          <a
            className="button small"
            href={consultationBookingHref}
            data-cta-id="article_consultation_booking"
          >
            30分のオンライン相談を予約
          </a>
        </li>
      </ul>
    </aside>
  );
}
