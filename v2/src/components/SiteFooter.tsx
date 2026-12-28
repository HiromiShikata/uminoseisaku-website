type FooterLink = {
  label: string;
  href: string;
};

type SiteFooterProps = {
  footerLinks: FooterLink[];
};

export const SiteFooter = ({ footerLinks }: SiteFooterProps) => {
  return (
    <>
      <style>{`
        .site-footer {
          background-color: #0d0d1a;
          color: rgba(255, 255, 255, 0.7);
          padding: 3rem 2rem;
        }
        .site-footer__inner {
          max-width: 1200px;
          margin: 0 auto;
          display: flex;
          flex-wrap: wrap;
          gap: 2rem;
          align-items: flex-start;
        }
        .site-footer__links {
          display: flex;
          flex-wrap: wrap;
          gap: 1.5rem;
          list-style: none;
          margin: 0;
          padding: 0;
          flex: 1;
        }
        .site-footer__link {
          color: rgba(255, 255, 255, 0.7);
          text-decoration: none;
          font-size: 0.9rem;
          transition: color 0.2s;
        }
        .site-footer__link:hover {
          color: #a0c4ff;
        }
        .site-footer__copyright {
          font-size: 0.85rem;
          color: rgba(255, 255, 255, 0.4);
          width: 100%;
          text-align: center;
          margin-top: 2rem;
          padding-top: 2rem;
          border-top: 1px solid rgba(255, 255, 255, 0.1);
        }
      `}</style>
      <footer className="site-footer">
        <div className="site-footer__inner">
          <ul className="site-footer__links">
            {footerLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="site-footer__link">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="site-footer__copyright">
            © {new Date().getFullYear()} UMINO Seisaku Inc. All rights reserved.
          </p>
        </div>
      </footer>
    </>
  );
};
