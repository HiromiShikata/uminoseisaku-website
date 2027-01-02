import { fireEvent, render, screen, within } from "@testing-library/react";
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
  aiInterviewEnabled: false,
  aiSlotStartsIso: [],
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

  it("renders interview kinds in an accessible button group", () => {
    render(
      <BookingApp
        {...props("flow")}
        aiInterviewEnabled
        aiSlotStartsIso={["2027-01-13T05:00:00.000Z"]}
      />,
    );

    const interviewKindChoice = screen.getByRole("group", {
      name: "面接の種類",
    });
    const aiInterviewButton = within(interviewKindChoice).getByRole("button", {
      name: "AI社員と話す",
    });
    const humanInterviewButton = within(interviewKindChoice).getByRole(
      "button",
      {
        name: "人と話す",
      },
    );

    expect(interviewKindChoice).toHaveClass("interview-kind-choice");
    expect(aiInterviewButton).toBeVisible();
    expect(humanInterviewButton).toBeVisible();
    expect(aiInterviewButton).toHaveAttribute("aria-pressed", "true");
    expect(humanInterviewButton).toHaveAttribute("aria-pressed", "false");
  });

  it.each([
    {
      interviewKind: "ai" as const,
      expectedText:
        "AI社員は架空のキャラクターで、実際の処理はAIと人間のハイブリッドで行います。30分、パソコンかスマートフォンのブラウザで、選んだAI社員と声で話します。",
    },
    {
      interviewKind: "human" as const,
      expectedText:
        "AI社員は架空のキャラクターで、実際の処理はAIと人間のハイブリッドで行います。30分、オンラインで、当社の担当がお話しします。",
    },
  ])(
    "renders the exact $interviewKind interview footer text",
    ({ interviewKind, expectedText }) => {
      render(
        <BookingApp
          {...props("flow")}
          aiInterviewEnabled
          aiSlotStartsIso={["2027-01-13T05:00:00.000Z"]}
          interviewKind={interviewKind}
        />,
      );

      expect(
        screen.getByText(expectedText, { selector: "p.small-print" })
          .textContent,
      ).toBe(expectedText);
    },
  );

  it("does not show an interview-kind choice when AI interviews are disabled", () => {
    render(<BookingApp {...props("flow")} />);

    expect(screen.queryByText("AI社員と話す")).not.toBeInTheDocument();
    expect(screen.queryByText("人と話す")).not.toBeInTheDocument();
  });
});
