export const NoTicketView = ({
  href,
  visible,
}: {
  href: string;
  visible: boolean;
}) => (
  <section id="no-ticket-view" data-testid="no-ticket-view" hidden={!visible}>
    <h1>AI社員との面接の予約</h1>
    <p>会場でお渡しした券のQRコードから開いてください。</p>
    <p>券をお持ちでない方は、こちらからご予約いただけます。</p>
    <p>
      <a id="no-ticket-link" href={href} rel="noopener">
        30分の予約ページを開く
      </a>
    </p>
  </section>
);
