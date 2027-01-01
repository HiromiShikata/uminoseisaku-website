export type SiteHeaderLink = { label: string; href: string };

export type SiteHeaderProps = {
  navigationItems?: SiteHeaderLink[];
};

const defaultNavigationItems: SiteHeaderLink[] = [
  { label: "技術", href: "/#technology" },
  { label: "事例", href: "/#cases" },
  { label: "サービス", href: "/#services" },
  { label: "技術情報", href: "/#information" },
  { label: "会社概要", href: "/#company" },
];

export function SiteHeader({
  navigationItems = defaultNavigationItems,
}: SiteHeaderProps) {
  return (
    <header className="site-header">
      <a className="site-brand" href="/#top">
        <img src="/img/umino-logo-ja.svg" alt="海野制作株式会社" />
      </a>
      <nav aria-label="メインナビゲーション">
        {navigationItems.map((item) => (
          <a key={item.href} href={item.href}>
            {item.label}
          </a>
        ))}
      </nav>
      <a
        className="button small"
        href="mailto:contact@uminoseisaku.com"
        data-cta-id="header-contact"
      >
        相談する
      </a>
    </header>
  );
}
