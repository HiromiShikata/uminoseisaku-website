import type { Applicant, ApplicantPhoto } from "./types";

import {
  benefitHeadlineFor,
  formatCountdown,
  formatJapanDateTime,
  formatYen,
  groupSlotsByJapanDate,
  halfMonthlyFeeYen,
  priceLinesFor,
  regularBookingMessageFor,
  type BenefitNotAppliedReason,
  visibleDayCount,
  type BenefitStatus,
} from "../../lib/expo2027-booking";

export const runBookingApp = (
  root: HTMLElement | null,
  applicants: Applicant[],
  photos: ApplicantPhoto,
) => {
  type ReservationView = {
    startsAt: string;
    applicantSlug: string;
    meetUrl: string | null;
    benefitApplied: boolean;
    benefitReason?: BenefitNotAppliedReason | null;
    invitedEmail?: string | null;
  };
  type TicketResponse = {
    benefitStatus: BenefitStatus;
    benefitRemainingSeconds: number;
    reservation: ReservationView | null;
  };
  type SlotsResponse = { interviewMinutes: number; slotStartsIso: string[] };
  type ErrorResponse = { error?: string };

  const apiBase = root?.dataset.apiBase ?? "";
  const fallbackUrl = root?.dataset.fallbackUrl ?? "";
  const ticket =
    new URLSearchParams(window.location.search).get("ticket") ?? "";
  const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
    document.getElementById(id) as T;
  const cardFor = (slug: string | null) =>
    slug === null
      ? null
      : document.querySelector<HTMLButtonElement>(
          `.applicant-card[data-slug="${slug}"]`,
        );

  const showOnly = (view: "flow" | "booked" | "fallback" | "no-ticket") => {
    $("booking-flow").hidden = view !== "flow";
    $("booked-view").hidden = view !== "booked";
    $("fallback-view").hidden = view !== "fallback";
    $("no-ticket-view").hidden = view !== "no-ticket";
  };
  const showNoTicket = () => {
    showOnly("no-ticket");
    $<HTMLAnchorElement>("no-ticket-link").href = fallbackUrl;
  };
  const showFallback = () => {
    showOnly("fallback");
    $<HTMLAnchorElement>("fallback-link").href = fallbackUrl;
  };
  const showError = (text: string) => {
    const box = $("form-error");
    box.textContent = text;
    box.hidden = false;
  };

  const requestJson = async <T>(
    path: string,
  ): Promise<{ status: number; body: T }> => {
    const response = await fetch(`${apiBase}${path}`);
    return { status: response.status, body: (await response.json()) as T };
  };
  const isCalendarAuthFailure = (result: { status: number; body: unknown }): boolean =>
    (result.status === 502 || result.status === 503) &&
    typeof result.body === "object" &&
    result.body !== null &&
    (result.body as ErrorResponse).error === "calendar-auth-failed";

  let selectedSlug: string | null = null;
  let selectedStartsAt: string | null = null;
  let benefitOpen = false;
  let countdownTimer: number | undefined;

  const renderPriceLine = () => {
    const price = $("price-line");
    const card = cardFor(selectedSlug);
    if (card === null) {
      price.hidden = true;
      return;
    }
    const monthly = Number(card.dataset.monthlyFee);
    const consent =
      benefitOpen && $<HTMLInputElement>("consent-checkbox").checked;
    price.replaceChildren(
      ...priceLinesFor({
        monthlyFeeYen: monthly,
        caseStudyConsent: consent,
      }).map((line) => {
        const span = document.createElement("span");
        span.dataset.testid = "price-line";
        span.textContent = line;
        return span;
      }),
    );
    price.hidden = false;
  };

  const setBenefitState = (status: BenefitStatus, remainingSeconds: number) => {
    window.clearTimeout(countdownTimer);
    const headline = benefitHeadlineFor(status);
    benefitOpen = status === "open";
    const bar = $("benefit-bar");
    bar.hidden = !benefitOpen && headline === null;
    $("benefit-lead").hidden = !benefitOpen;
    $("consent-row").hidden = !benefitOpen;
    $("consent-disclosure").hidden = !benefitOpen;
    if (!benefitOpen) {
      $<HTMLInputElement>("consent-checkbox").checked = false;
    }
    for (const half of document.querySelectorAll<HTMLElement>(
      ".applicant-half-fee",
    )) {
      half.hidden = !benefitOpen;
    }
    $("selected-half").hidden = !benefitOpen;
    if (!benefitOpen && headline !== null) {
      $("benefit-bar-text").textContent = headline;
    }
    if (benefitOpen) {
      const startedAt = performance.now();
      const tick = () => {
        const left = remainingSeconds - (performance.now() - startedAt) / 1000;
        if (left <= 0) {
          setBenefitState("expired", 0);
          return;
        }
        $("benefit-countdown").textContent = formatCountdown(left);
        countdownTimer = window.setTimeout(tick, 1000);
      };
      $("benefit-bar-text").innerHTML =
        '<span class="benefit-bar-label">半額の受付</span><span class="benefit-bar-time">あと <span id="benefit-countdown"></span></span>';
      bar.hidden = false;
      tick();
    }
    renderPriceLine();
  };

  const renderApplicantHalfFees = () => {
    for (const card of document.querySelectorAll<HTMLButtonElement>(
      ".applicant-card",
    )) {
      const monthly = Number(card.dataset.monthlyFee);
      const half = card.querySelector(".applicant-half-fee");
      if (half)
        half.textContent = `半額 ${formatYen(halfMonthlyFeeYen(monthly))}`;
    }
  };

  const renderTimes = (startsAtIsos: string[]) => {
    const times = $("slot-times");
    times.replaceChildren();
    for (const startsAtIso of startsAtIsos) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "slot-time";
      button.dataset.testid = "slot-button";
      button.textContent = formatJapanDateTime(startsAtIso).timeLabel;
      button.dataset.startsAt = startsAtIso;
      button.setAttribute(
        "aria-pressed",
        String(startsAtIso === selectedStartsAt),
      );
      button.addEventListener("click", () => {
        selectedStartsAt = startsAtIso;
        for (const other of times.querySelectorAll("button"))
          other.setAttribute("aria-pressed", "false");
        button.setAttribute("aria-pressed", "true");
      });
      times.appendChild(button);
    }
  };

  const renderSlots = (slotStartsIso: string[]) => {
    const days = $("slot-days");
    const more = $<HTMLButtonElement>("more-days");
    days.replaceChildren();
    $("slot-times").replaceChildren();
    $("slot-empty").hidden = slotStartsIso.length > 0;
    const groups = groupSlotsByJapanDate(
      slotStartsIso.map((startsAtIso) => ({ startsAtIso })),
    );
    groups.forEach((group, index) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "slot-day";
      chip.textContent = group.label;
      chip.setAttribute("aria-pressed", String(index === 0));
      if (index >= visibleDayCount) chip.hidden = true;
      chip.addEventListener("click", () => {
        for (const other of days.querySelectorAll("button"))
          other.setAttribute("aria-pressed", "false");
        chip.setAttribute("aria-pressed", "true");
        renderTimes(group.startsAtIsos);
      });
      days.appendChild(chip);
      if (index === 0) renderTimes(group.startsAtIsos);
    });
    more.hidden = groups.length <= visibleDayCount;
    more.onclick = () => {
      for (const chip of days.querySelectorAll<HTMLButtonElement>(".slot-day"))
        chip.hidden = false;
      more.hidden = true;
    };
  };

  const renderSelectedApplicant = () => {
    const card = cardFor(selectedSlug);
    const panel = $("selected-applicant-panel");
    if (card === null || selectedSlug === null) {
      panel.hidden = true;
      return;
    }
    const photo = $<HTMLImageElement>("selected-photo");
    photo.src = photos[selectedSlug] ?? "";
    $("selected-role").textContent = card.dataset.role ?? "";
    $("selected-name").textContent = card.dataset.name ?? "";
    $("selected-pitch").textContent = card.dataset.catch ?? "";
    const monthly = Number(card.dataset.monthlyFee);
    $("selected-fee").textContent = `月額 ${formatYen(monthly)}（税抜）`;
    $("selected-half").textContent =
      `半額 ${formatYen(halfMonthlyFeeYen(monthly))}（税抜）`;
    panel.hidden = false;
    panel.scrollIntoView({ block: "start" });
  };

  const renderBooked = (reservation: ReservationView) => {
    const card = cardFor(reservation.applicantSlug);
    $("booked-title").textContent =
      `${card?.dataset.name ?? ""}との面接を予約しました`;
    const photo = $<HTMLImageElement>("booked-photo");
    photo.src = photos[reservation.applicantSlug] ?? "";
    const when = formatJapanDateTime(reservation.startsAt);
    $("booked-when").textContent =
      `${when.dateLabel} ${when.timeLabel}（日本時間）、30分`;
    const invite = $("booked-invite");
    invite.hidden = !reservation.invitedEmail;
    $("booked-email").textContent = reservation.invitedEmail ?? "";
    const meet = $<HTMLAnchorElement>("booked-meet");
    meet.href = reservation.meetUrl ?? "#";
    meet.hidden = reservation.meetUrl === null;
    $("booked-meet-pending").hidden = reservation.meetUrl !== null;
    window.clearTimeout(countdownTimer);
    $("benefit-bar").hidden = true;
    const benefit = $("booked-benefit");
    benefit.hidden = false;
    benefit.textContent = reservation.benefitApplied
      ? "最初の3か月は半額の対象です。"
      : regularBookingMessageFor({
          reason: reservation.benefitReason ?? null,
          monthlyFeeYen: Number(card?.dataset.monthlyFee ?? 0),
        });
    showOnly("booked");
  };

  const load = async () => {
    if (ticket.length === 0) {
      showNoTicket();
      return;
    }
    if (apiBase.length === 0) {
      showFallback();
      return;
    }
    renderApplicantHalfFees();
    const status = await requestJson<TicketResponse>(
      `/api/tickets/${encodeURIComponent(ticket)}`,
    );
    if (status.body.benefitStatus === "invalid") {
      showFallback();
      return;
    }
    if (status.body.reservation !== null) {
      renderBooked(status.body.reservation);
      return;
    }
    showOnly("flow");
    setBenefitState(
      status.body.benefitStatus,
      status.body.benefitRemainingSeconds,
    );
    const slots = await requestJson<SlotsResponse>("/api/interview-slots");
    if (isCalendarAuthFailure(slots)) {
      showFallback();
      return;
    }
    renderSlots(slots.body.slotStartsIso);
  };

  document
    .getElementById("applicant-grid")
    ?.addEventListener("click", (event) => {
      const card = (event.target as HTMLElement).closest<HTMLButtonElement>(
        ".applicant-card",
      );
      if (!card) return;
      selectedSlug = card.dataset.slug ?? null;
      for (const other of document.querySelectorAll<HTMLButtonElement>(
        ".applicant-card",
      )) {
        other.setAttribute("aria-pressed", String(other === card));
      }
      renderSelectedApplicant();
      renderPriceLine();
    });

  $("change-applicant").addEventListener("click", () => {
    $("applicant-grid").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  $("consent-checkbox").addEventListener("change", renderPriceLine);

  $("reserve-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    $("form-error").hidden = true;
    if (selectedSlug === null || selectedStartsAt === null) {
      showError("応募者と日時を選んでください。");
      return;
    }
    if (!form.reportValidity()) return;
    const button = $<HTMLButtonElement>("reserve-button");
    button.disabled = true;
    const result = await fetch(
      `${apiBase}/api/interviews/${encodeURIComponent(ticket)}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicantSlug: selectedSlug,
          startsAt: selectedStartsAt,
          companyName: String(data.get("companyName") ?? ""),
          personName: String(data.get("personName") ?? ""),
          email: String(data.get("email") ?? ""),
          caseStudyConsent:
            benefitOpen && data.get("caseStudyConsent") === "on",
        }),
      },
    );
    button.disabled = false;
    if (result.status === 200) {
      renderBooked((await result.json()) as ReservationView);
      return;
    }
    if (result.status === 403) {
      showFallback();
      return;
    }
    if (isCalendarAuthFailure({ status: result.status, body: await result.json() })) {
      showFallback();
      return;
    }
    if (result.status === 409) {
      showError("その時間は埋まりました。別の日時を選んでください。");
      const slots = await requestJson<SlotsResponse>("/api/interview-slots");
      renderSlots(slots.body.slotStartsIso);
      return;
    }
    showError("予約できませんでした。少し後に、もう一度お試しください。");
  });

  load().catch(() => {
    const notice = $("notice");
    notice.textContent =
      "読み込めませんでした。少し後に、もう一度お試しください。";
    notice.hidden = false;
  });
};
