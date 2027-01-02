import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BookingApp, type BookingAppProps } from "./BookingApp";

const applicants = [
  {
    slug: "accounting",
    role: "経理",
    name: "あかり",
    catch: "数字を整えます",
    monthlyFeeYen: 100000,
  },
];
const photos = { accounting: "accounting.webp" };
const noop = vi.fn();

const props = (view: BookingAppProps["view"]): BookingAppProps => ({
  applicants,
  photos,
  fallbackUrl: "https://calendar.example.test",
  view,
  selectedSlug: "accounting",
  selectedStartsAt: "2027-01-13T05:00:00.000Z",
  benefitStatus: "open",
  benefitRemainingSeconds: 600,
  slotStartsIso: ["2027-01-13T05:00:00.000Z"],
  selectedDay: 0,
  showAllDays: false,
  consent: false,
  error: "",
  notice: "",
  submitting: false,
  reservation: null,
  onApplicantSelect: noop,
  onDaySelect: noop,
  onTimeSelect: noop,
  onShowAllDays: noop,
  onConsentChange: noop,
  onSubmit: noop,
});

describe("BookingApp", () => {
  it.each([
    { view: "no-ticket" as const, text: "AI社員との面接の予約" },
    { view: "fallback" as const, text: "この券では予約できません" },
    { view: "flow" as const, text: "どの応募者と面接しますか。" },
  ])("renders the $view view from props without fetching", ({ view, text }) => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    render(<BookingApp {...props(view)} />);

    expect(screen.getByText(text)).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();
    fetchMock.mockRestore();
  });

  it("renders a booked reservation from props", () => {
    const reservation = {
      startsAt: "2027-01-13T05:00:00.000Z",
      applicantSlug: "accounting",
      meetUrl: "https://meet.example.test/room",
      benefitApplied: true,
      invitedEmail: "taro@example.com",
    };

    render(<BookingApp {...props("booked")} reservation={reservation} />);

    expect(screen.getByText("あかりとの面接を予約しました")).toBeVisible();
  });

  it("emits the applicant selection callback from the flow view", () => {
    const onApplicantSelect = vi.fn();

    render(
      <BookingApp {...props("flow")} onApplicantSelect={onApplicantSelect} />,
    );

    fireEvent.click(screen.getByTestId("applicant-card"));

    expect(onApplicantSelect).toHaveBeenCalledWith("accounting");
  });

  it.each([
    { benefitStatus: "open" as const },
    { benefitStatus: "expired" as const },
  ])(
    "shows the purpose paragraph with the tally notice when benefitStatus is $benefitStatus",
    ({ benefitStatus }) => {
      const { container } = render(
        <BookingApp {...props("flow")} benefitStatus={benefitStatus} />,
      );

      const purpose = container.querySelector("p.purpose");
      expect(purpose?.textContent).toBe(
        "面接のご連絡と準備に使います。選ばれた役割は、会社名とお名前を除いた件数として集計し、公表することがあります。プライバシーポリシー",
      );
      expect(
        purpose?.querySelector('a[href="/privacypolicy/"]'),
      ).toBeInTheDocument();
    },
  );
});
