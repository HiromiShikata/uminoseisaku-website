import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";

describe("header and footer CTA identifiers", () => {
  it("gives the header contact button its own cta id", () => {
    const markup = renderToStaticMarkup(<SiteHeader />);
    expect(markup).toContain('data-cta-id="header-contact"');
    expect(markup.match(/data-cta-id=/g)?.length).toBe(1);
  });

  it("gives only the mailto footer link a cta id", () => {
    const markup = renderToStaticMarkup(<SiteFooter />);
    expect(markup).toContain('data-cta-id="footer-subscribe"');
    expect(markup.match(/data-cta-id=/g)?.length).toBe(1);
  });
});
