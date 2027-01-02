import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AuthorByline } from "./AuthorByline";
import {
  advisoryServicesHref,
  consultationBookingHref,
  ConsultationCallout,
} from "./ConsultationCallout";

describe("ConsultationCallout", () => {
  it("links the two consultation actions with their measured cta ids", () => {
    const markup = renderToStaticMarkup(<ConsultationCallout />);
    expect(markup).toContain(
      `href="${advisoryServicesHref}" data-cta-id="article_advisory_services"`,
    );
    expect(markup).toContain(
      `href="${consultationBookingHref}" data-cta-id="article_consultation_booking"`,
    );
    expect(markup).toContain("顧問契約の内容");
    expect(markup).toContain("30分のオンライン相談を予約");
  });
});

describe("AuthorByline", () => {
  it("links the name only when a profile href is given", () => {
    expect(
      renderToStaticMarkup(
        <AuthorByline
          name="架空の著者"
          title="架空の肩書き"
          href="/blog/fictional-profile/"
        />,
      ),
    ).toContain('<a href="/blog/fictional-profile/">架空の著者</a>');
    const unlinked = renderToStaticMarkup(
      <AuthorByline name="架空の著者" title="架空の肩書き" />,
    );
    expect(unlinked).not.toContain("<a ");
    expect(unlinked).toContain("<span>架空の著者</span>");
  });
});
