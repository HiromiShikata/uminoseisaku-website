import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BookingPage } from "./BookingPage";
import { useInterviewBooking } from "./adapter/repository/useInterviewBooking";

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
const slotOne = "2027-01-13T05:00:00.000Z";
const slotTwo = "2027-01-14T05:00:00.000Z";
const ticketStatus = {
  benefitStatus: "open",
  benefitRemainingSeconds: 600,
  reservation: null,
};

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

const renderPage = () =>
  render(
    <BookingPage
      applicants={applicants}
      photos={photos}
      apiBase="https://booking.example.test"
      fallbackUrl="https://calendar.example.test"
    />,
  );

const loadFlow = (fetchMock: ReturnType<typeof vi.fn>, slots = [slotOne]) => {
  fetchMock
    .mockResolvedValueOnce(jsonResponse(ticketStatus))
    .mockResolvedValueOnce(
      jsonResponse({ interviewMinutes: 30, slotStartsIso: slots }),
    );
};

const fillAndSubmit = () => {
  fireEvent.click(screen.getByTestId("applicant-card"));
  fireEvent.click(screen.getByTestId("slot-button"));
  fireEvent.change(screen.getByLabelText("会社名"), {
    target: { value: "株式会社テスト" },
  });
  fireEvent.change(screen.getByLabelText("氏名"), {
    target: { value: "テスト 太郎" },
  });
  fireEvent.change(screen.getByLabelText("メールアドレス"), {
    target: { value: "taro@example.com" },
  });
  fireEvent.submit(screen.getByRole("button", { name: "面接を予約する" }));
};

const InterviewBookingHookHarness = ({
  nextInterviewKind,
}: {
  nextInterviewKind: "ai" | "human";
}) => {
  const state = useInterviewBooking({ applicants, apiBase: "" });
  return (
    <>
      <output data-testid="selected-starts-at">
        {state.selectedStartsAt ?? ""}
      </output>
      <output data-testid="interview-kind">{state.interviewKind}</output>
      <button
        type="button"
        onClick={() => state.onTimeSelect("2027-01-13T05:00:00.000Z")}
      >
        select time
      </button>
      <button
        type="button"
        onClick={() => state.onInterviewKindChange(nextInterviewKind)}
      >
        change kind
      </button>
    </>
  );
};

beforeEach(() => {
  HTMLElement.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState({}, "", "/expo2027/book/");
});

describe("BookingPage current booking flow", () => {
  it.each([
    { initialInterviewKind: "human" as const, changedInterviewKind: "ai" as const },
  ])(
    "clears the selected start when changing interview kind from $initialInterviewKind to $changedInterviewKind",
    ({ changedInterviewKind }) => {
      render(
        <InterviewBookingHookHarness nextInterviewKind={changedInterviewKind} />,
      );

      fireEvent.click(screen.getByRole("button", { name: "select time" }));
      expect(screen.getByTestId("selected-starts-at")).toHaveTextContent(
        "2027-01-13T05:00:00.000Z",
      );

      fireEvent.click(screen.getByRole("button", { name: "change kind" }));

      expect(screen.getByTestId("selected-starts-at")).toBeEmptyDOMElement();
      expect(screen.getByTestId("interview-kind")).toHaveTextContent(
        changedInterviewKind,
      );
    },
  );

  it("shows the no-ticket view without requesting the API", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    renderPage();

    expect(
      await screen.findByText(
        "会場でお渡しした券のQRコードから開いてください。",
      ),
    ).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("loads applicants and slots for a valid ticket", async () => {
    window.history.replaceState({}, "", "/expo2027/book/?ticket=valid-ticket");
    const fetchMock = vi.spyOn(globalThis, "fetch");
    loadFlow(fetchMock);

    renderPage();

    expect(await screen.findByText("どの応募者と面接しますか。")).toBeVisible();
    expect(screen.getByText("あかり")).toBeVisible();
    expect(screen.getByRole("button", { name: "14:00" })).toBeVisible();
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "https://booking.example.test/api/tickets/valid-ticket",
    );
  });

  it("shows the booked view after a successful reservation", async () => {
    window.history.replaceState({}, "", "/expo2027/book/?ticket=valid-ticket");
    const fetchMock = vi.spyOn(globalThis, "fetch");
    loadFlow(fetchMock);
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        startsAt: slotOne,
        applicantSlug: "accounting",
        meetUrl: "https://meet.example.test/room",
        benefitApplied: true,
        invitedEmail: "taro@example.com",
      }),
    );

    renderPage();
    await screen.findByText("どの応募者と面接しますか。");
    fillAndSubmit();

    expect(
      await screen.findByText("あかりとの面接を予約しました"),
    ).toBeVisible();
    expect(fetchMock).toHaveBeenLastCalledWith(
      "https://booking.example.test/api/interviews/valid-ticket",
      expect.objectContaining({ method: "PUT" }),
    );
  });

  it("shows the fallback view when booking is forbidden", async () => {
    window.history.replaceState({}, "", "/expo2027/book/?ticket=valid-ticket");
    const fetchMock = vi.spyOn(globalThis, "fetch");
    loadFlow(fetchMock);
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ error: "invalid-ticket" }, 403),
    );

    renderPage();
    await screen.findByText("どの応募者と面接しますか。");
    fillAndSubmit();

    expect(await screen.findByText("この券では予約できません")).toBeVisible();
  });

  it("shows the fallback view when booking is forbidden with a non-JSON response", async () => {
    window.history.replaceState({}, "", "/expo2027/book/?ticket=valid-ticket");
    const fetchMock = vi.spyOn(globalThis, "fetch");
    loadFlow(fetchMock);
    fetchMock.mockResolvedValueOnce(new Response("Forbidden", { status: 403 }));

    renderPage();
    await screen.findByText("どの応募者と面接しますか。");
    fillAndSubmit();

    expect(await screen.findByText("この券では予約できません")).toBeVisible();
  });

  it("shows the slot-taken message and reloads slots after a 409", async () => {
    window.history.replaceState({}, "", "/expo2027/book/?ticket=valid-ticket");
    const fetchMock = vi.spyOn(globalThis, "fetch");
    loadFlow(fetchMock);
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ error: "slot-unavailable" }, 409))
      .mockResolvedValueOnce(
        jsonResponse({ interviewMinutes: 30, slotStartsIso: [slotTwo] }),
      );

    renderPage();
    await screen.findByText("どの応募者と面接しますか。");
    fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "その時間は埋まりました。別の日時を選んでください。",
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "14:00" })).toBeVisible(),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      "https://booking.example.test/api/interview-slots",
    );
  });

  it("shows the daily-limit message and reloads slots after a daily-limit 409", async () => {
    window.history.replaceState({}, "", "/expo2027/book/?ticket=valid-ticket");
    const fetchMock = vi.spyOn(globalThis, "fetch");
    loadFlow(fetchMock);
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({ error: "daily-limit-reached" }, 409),
      )
      .mockResolvedValueOnce(
        jsonResponse({ interviewMinutes: 30, slotStartsIso: [slotTwo] }),
      );

    renderPage();
    await screen.findByText("どの応募者と面接しますか。");
    fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "その日の予約は上限に達しました。別の日を選んでください。",
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "14:00" })).toBeVisible(),
    );
  });

  it("shows a generic error after an unexpected booking failure", async () => {
    window.history.replaceState({}, "", "/expo2027/book/?ticket=valid-ticket");
    const fetchMock = vi.spyOn(globalThis, "fetch");
    loadFlow(fetchMock);
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ error: "calendar-unavailable" }, 500),
    );

    renderPage();
    await screen.findByText("どの応募者と面接しますか。");
    fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "予約できませんでした。少し後に、もう一度お試しください。",
    );
  });

  it("keeps the entered values and allows retry after a connection failure", async () => {
    window.history.replaceState({}, "", "/expo2027/book/?ticket=valid-ticket");
    const fetchMock = vi.spyOn(globalThis, "fetch");
    loadFlow(fetchMock);
    fetchMock
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(
        jsonResponse({
          startsAt: slotOne,
          applicantSlug: "accounting",
          meetUrl: "https://meet.example.test/room",
          benefitApplied: true,
          invitedEmail: "taro@example.com",
        }),
      );

    renderPage();
    await screen.findByText("どの応募者と面接しますか。");
    fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "予約できませんでした。少し後に、もう一度お試しください。",
    );
    expect(screen.getByLabelText("会社名")).toHaveValue("株式会社テスト");
    expect(screen.getByLabelText("氏名")).toHaveValue("テスト 太郎");
    expect(screen.getByLabelText("メールアドレス")).toHaveValue(
      "taro@example.com",
    );
    const submitButton = screen.getByRole("button", { name: "面接を予約する" });
    expect(submitButton).toBeEnabled();

    fireEvent.submit(submitButton);

    expect(
      await screen.findByText("あかりとの面接を予約しました"),
    ).toBeVisible();
  });

  it("shows a generic error after a non-JSON 500 booking failure", async () => {
    window.history.replaceState({}, "", "/expo2027/book/?ticket=valid-ticket");
    const fetchMock = vi.spyOn(globalThis, "fetch");
    loadFlow(fetchMock);
    fetchMock.mockResolvedValueOnce(
      new Response("Internal Server Error", { status: 500 }),
    );

    renderPage();
    await screen.findByText("どの応募者と面接しますか。");
    fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "予約できませんでした。少し後に、もう一度お試しください。",
    );
  });

  it.each([
    ["slot-unavailable", "その時間は埋まりました。別の日時を選んでください。"],
    [
      "daily-limit-reached",
      "その日の予約は上限に達しました。別の日を選んでください。",
    ],
  ])(
    "keeps the original 409 message when reloading slots fails (%s)",
    async (error, message) => {
      window.history.replaceState(
        {},
        "",
        "/expo2027/book/?ticket=valid-ticket",
      );
      const fetchMock = vi.spyOn(globalThis, "fetch");
      loadFlow(fetchMock);
      fetchMock
        .mockResolvedValueOnce(jsonResponse({ error }, 409))
        .mockRejectedValueOnce(new TypeError("Failed to fetch"));

      renderPage();
      await screen.findByText("どの応募者と面接しますか。");
      fillAndSubmit();

      expect(await screen.findByRole("alert")).toHaveTextContent(message);
    },
  );

  it("shows a validation error when no applicant or time is selected", async () => {
    window.history.replaceState({}, "", "/expo2027/book/?ticket=valid-ticket");
    const fetchMock = vi.spyOn(globalThis, "fetch");
    loadFlow(fetchMock);

    renderPage();
    await screen.findByText("どの応募者と面接しますか。");
    fireEvent.submit(screen.getByRole("button", { name: "面接を予約する" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "応募者と日時を選んでください。",
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
