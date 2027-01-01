export type SiteFooterLink = { label: string; href: string };

export type SiteFooterProps = {
  footerLinks?: SiteFooterLink[];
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
}: SiteFooterProps) {
  return (
    <footer className="site-footer">
      <img src="/img/umino-logo-ja.svg" alt="海野制作株式会社" />
      {footerLinks.length > 0 && (
        <nav className="footer-links" aria-label="補助リンク">
          {footerLinks.map((item) => (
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
      )}
      <span>© 海野制作株式会社</span>
    </footer>
  );
}
