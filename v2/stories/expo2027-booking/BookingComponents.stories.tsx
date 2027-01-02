import type { Meta, StoryObj } from "@storybook/react-vite";
import { ApplicantGrid } from "../../src/features/expo2027-booking/components/ApplicantGrid";
import {
  BenefitBar,
  BookingApp,
} from "../../src/features/expo2027-booking/components/BookingApp";
import { BookedView } from "../../src/features/expo2027-booking/components/BookedView";
import { FallbackView } from "../../src/features/expo2027-booking/components/FallbackView";
import { NoTicketView } from "../../src/features/expo2027-booking/components/NoTicketView";
import { ReservationForm } from "../../src/features/expo2027-booking/components/ReservationForm";
import { SelectedApplicantPanel } from "../../src/features/expo2027-booking/components/SelectedApplicantPanel";
import { SlotPicker } from "../../src/features/expo2027-booking/components/SlotPicker";
import {
  placeholderApplicants,
  placeholderImage,
  placeholderPhotos,
} from "../fixtures/expo2027-booking";

const meta: Meta = {
  title: "pages/expo2027booking/components",
  parameters: { layout: "padded" },
};
export default meta;
const noop = () => undefined;
const applicant = placeholderApplicants[0];
const slots = [
  {
    dateKey: "2027-01-01",
    label: "1月1日（金）",
    startsAtIsos: ["2027-01-01T01:00:00Z"],
  },
];
export const BookingAppStory: StoryObj = {
  render: () => (
    <BookingApp
      applicants={placeholderApplicants}
      photos={placeholderPhotos}
      fallbackUrl="#"
      view="flow"
      selectedSlug={null}
      selectedStartsAt={null}
      benefitStatus="open"
      benefitRemainingSeconds={600}
      slotStartsIso={[]}
      aiInterviewEnabled
      aiSlotStartsIso={["2027-01-22T03:00:00Z", "2027-01-22T12:00:00Z"]}
      interviewKind="ai"
      onInterviewKindChange={noop}
      selectedDay={0}
      showAllDays={false}
      consent={false}
      error=""
      notice=""
      submitting={false}
      reservation={null}
      onApplicantSelect={noop}
      onDaySelect={noop}
      onTimeSelect={noop}
      onShowAllDays={noop}
      onConsentChange={noop}
      onSubmit={noop}
    />
  ),
};
export const BookingAppAiDisabledStory: StoryObj = {
  render: () => (
    <BookingApp
      applicants={placeholderApplicants}
      photos={placeholderPhotos}
      fallbackUrl="#"
      view="flow"
      selectedSlug={null}
      selectedStartsAt={null}
      benefitStatus="open"
      benefitRemainingSeconds={600}
      slotStartsIso={["2027-01-22T01:00:00Z", "2027-01-22T08:00:00Z"]}
      aiInterviewEnabled={false}
      aiSlotStartsIso={[]}
      interviewKind="human"
      onInterviewKindChange={noop}
      selectedDay={0}
      showAllDays={false}
      consent={false}
      error=""
      notice=""
      submitting={false}
      reservation={null}
      onApplicantSelect={noop}
      onDaySelect={noop}
      onTimeSelect={noop}
      onShowAllDays={noop}
      onConsentChange={noop}
      onSubmit={noop}
    />
  ),
};
export const ApplicantGridStory: StoryObj = {
  render: () => (
    <ApplicantGrid
      applicants={placeholderApplicants}
      photos={{
        translation: placeholderImage,
        "customer-support": placeholderImage,
        engineering: placeholderImage,
      }}
      selectedSlug={null}
      benefitOpen
      onSelect={noop}
    />
  ),
};
export const BenefitBarStory: StoryObj = {
  render: () => <BenefitBar status="open" remainingSeconds={600} />,
};
export const SelectedApplicantPanelStory: StoryObj = {
  render: () => (
    <SelectedApplicantPanel
      applicant={applicant}
      photo={placeholderImage}
      benefitOpen
      onChange={noop}
    />
  ),
};
export const SlotPickerStory: StoryObj = {
  render: () => (
    <SlotPicker
      groups={slots}
      selectedDay={0}
      selectedStartsAt={null}
      onDaySelect={noop}
      onTimeSelect={noop}
      showAll={false}
      onShowAll={noop}
    />
  ),
};
export const ReservationFormStory: StoryObj = {
  render: () => (
    <ReservationForm
      benefitOpen
      consent={false}
      priceLines={["月額 80,000円（税抜）"]}
      error=""
      submitting={false}
      onConsentChange={noop}
      onSubmit={noop}
    />
  ),
};
export const BookedViewStory: StoryObj = {
  render: () => (
    <BookedView
      reservation={{
        startsAt: "2027-01-01T01:00:00Z",
        applicantSlug: applicant.slug,
        meetUrl: null,
        benefitApplied: true,
        invitedEmail: "attendee@example.com",
      }}
      applicant={applicant}
      photo={placeholderImage}
      when="1月1日（金） 10:00（日本時間）、30分"
      benefitMessage="最初の3か月は半額の対象です。"
    />
  ),
};
export const FallbackViewStory: StoryObj = {
  render: () => <FallbackView href="#" visible />,
};
export const NoTicketViewStory: StoryObj = {
  render: () => <NoTicketView href="#" visible />,
};
