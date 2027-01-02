import "../styles/language-switcher.css";

export type LanguageSwitcherLink = {
  menuName: string;
  htmlLang: string;
  hreflang: string;
  href: string;
  isCurrent: boolean;
};

export type LanguageSwitcherProps = {
  currentLanguage: { menuName: string; htmlLang: string };
  links: LanguageSwitcherLink[];
};

export function LanguageSwitcher({
  currentLanguage,
  links,
}: LanguageSwitcherProps) {
  return (
    <details className="language-switcher">
      <summary>
        <svg
          className="language-switcher-icon"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <circle
            cx="12"
            cy="12"
            r="9.25"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <ellipse
            cx="12"
            cy="12"
            rx="4"
            ry="9.25"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M2.75 12h18.5M4.2 7.5h15.6M4.2 16.5h15.6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
        <span lang={currentLanguage.htmlLang}>{currentLanguage.menuName}</span>
      </summary>
      <ul className="language-switcher-menu">
        {links.map((link) => (
          <li key={link.htmlLang}>
            <a
              href={link.href}
              lang={link.htmlLang}
              hrefLang={link.hreflang}
              aria-current={link.isCurrent ? "true" : undefined}
            >
              {link.menuName}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
