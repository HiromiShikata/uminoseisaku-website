export const FallbackView = ({
  href,
  visible,
}: {
  href: string;
  visible: boolean;
}) => (
  <section id="fallback-view" hidden={!visible}>
    <h1>この券では予約できません</h1>
    <p>券のQRコードを、もう一度読み取ってください。</p>
    <p>読み取れないときは、こちらからご予約いただけます。</p>
    <p>
      <a id="fallback-link" href={href} rel="noopener">
        30分の予約ページを開く
      </a>
    </p>
  </section>
);
