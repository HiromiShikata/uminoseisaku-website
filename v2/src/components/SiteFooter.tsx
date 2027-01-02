export type SiteFooterLink = { label: string; href: string };

export type SiteFooterProps = {
  footerLinks?: SiteFooterLink[];
  publicWorks?: boolean;
  publicNews?: boolean;
};

const defaultFooterLinks: SiteFooterLink[] = [
  {
    label: "Subscribe to Our Newsletter",
    href: "mailto:subscribe-request@uminoseisaku.com?subject=Subscribe%20to%20Our%20Newsletter&body=Please%20send%20this%20email%20to%20the%20subscription.%0D%0AThank%20you.",
  },
  { label: "プライバシーポリシー", href: "/privacypolicy.html" },
  { label: "利用規約", href: "/termsofservice.html" },
  { label: "会社案内", href: "/about.html" },
  { label: "サービス", href: "/#services" },
];

export function SiteFooter({
  footerLinks = defaultFooterLinks,
  publicWorks = false,
  publicNews = false,
}: SiteFooterProps) {
  const visibleFooterLinks = [
    ...footerLinks,
    ...(publicWorks ? [{ label: "実績", href: "/works/" }] : []),
    ...(publicNews ? [{ label: "ニュース", href: "/news/" }] : []),
  ];
  return (
    <footer className="site-footer">
      <img src="/img/umino-logo-ja.svg" alt="海野制作株式会社" />
      <nav className="footer-links" aria-label="補助リンク">
        {visibleFooterLinks.map((item) => (
          <a
            key={item.href}
            href={item.href}
            data-cta-id={
              item.href.startsWith("mailto:") ? "footer-subscribe" : undefined
            }
          >
            {item.label}
          </a>
        ))}
      </nav>
      <address className="footer-company">
        <span>海野制作株式会社</span>
        <span>東京都港区南青山２丁目２－１５</span>
        <span>ＷＩＮ青山５３１</span>
      </address>
      <span>© 海野制作株式会社</span>
    </footer>
  );
}
