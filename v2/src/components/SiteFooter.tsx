import {
  COMPANY_HEAD_OFFICE_ADDRESS,
  COMPANY_NAME_JA,
  COMPANY_POSTAL_CODE,
} from "../company-identity";

export type SiteFooterLink = { label: string; href: string };

export type SiteFooterProps = {
  footerLinks?: SiteFooterLink[];
  publicWorks?: boolean;
  publicNews?: boolean;
};

const defaultFooterLinks: SiteFooterLink[] = [
  {
    label: "メールマガジンの登録",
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
      <img src="/img/umino-logo-ja-reverse.svg" alt={COMPANY_NAME_JA} />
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
        <span>{COMPANY_NAME_JA}</span>
        <span>
          {COMPANY_POSTAL_CODE} {COMPANY_HEAD_OFFICE_ADDRESS}
        </span>
      </address>
      <span>© {COMPANY_NAME_JA}</span>
    </footer>
  );
}
