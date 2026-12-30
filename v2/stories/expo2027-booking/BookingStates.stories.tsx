import type { Meta, StoryObj } from "@storybook/react-vite";
import { ApplicantGrid } from "../../src/features/expo2027-booking/components/ApplicantGrid";
import { SelectedApplicantPanel } from "../../src/features/expo2027-booking/components/SelectedApplicantPanel";
import {
  placeholderApplicants,
  placeholderPhotos,
} from "../fixtures/expo2027-booking";

const State = ({
  selected = false,
  message = "",
}: {
  selected?: boolean;
  message?: string;
}) => (
  <div className="expo2027-book-page">
    <p>{message}</p>
    {selected ? (
      <SelectedApplicantPanel
        applicant={placeholderApplicants[0]}
        photo={placeholderPhotos["placeholder-a"]}
        benefitOpen
        onChange={() => undefined}
      />
    ) : (
      <ApplicantGrid
        applicants={placeholderApplicants}
        photos={placeholderPhotos}
        selectedSlug={null}
        benefitOpen
        onSelect={() => undefined}
      />
    )}
  </div>
);
const meta: Meta<typeof State> = {
  title: "pages/expo2027booking/states",
  component: State,
  parameters: { layout: "padded" },
};
export default meta;
type Story = StoryObj<typeof State>;
export const NoTicket: Story = {
  render: () => (
    <State message="会場でお渡しした券のQRコードから開いてください。" />
  ),
};
export const Opened: Story = { render: () => <State /> };
export const SelectedConsentUnchecked: Story = {
  render: () => <State selected message="Placeholder pitch A" />,
};
export const SelectedConsentChecked: Story = {
  render: () => <State selected message="最初の3か月 月額 40,000円（税抜）" />,
};
export const SelectedViewport: Story = { render: () => <State selected /> };
export const Booked: Story = {
  render: () => <State selected message="最初の3か月は半額の対象です。" />,
};
export const BookedRegularFee: Story = {
  render: () => (
    <State
      selected
      message="半額は1社1名のため、通常の月額（80,000円・税抜）での予約です。"
    />
  ),
};
export const WindowExpired: Story = {
  render: () => (
    <State
      selected
      message="10分を過ぎたため、通常の月額（80,000円・税抜）での予約です。"
    />
  ),
};
export const SeatsFull: Story = {
  render: () => (
    <State
      selected
      message="半額の10社に届いたため、通常の月額（80,000円・税抜）での予約です。"
    />
  ),
};
export const NoConsent: Story = {
  render: () => (
    <State selected message="通常の月額（80,000円・税抜）での予約です。" />
  ),
};
export const HalfPriceEnded: Story = {
  render: () => <State message="半額の受付は終了しました" />,
};
export const InvalidTicket: Story = {
  render: () => <State message="この券では予約できません" />,
};
export const HalfPriceFull: Story = {
  render: () => <State message="半額の10社は受付を終了しました" />,
};
