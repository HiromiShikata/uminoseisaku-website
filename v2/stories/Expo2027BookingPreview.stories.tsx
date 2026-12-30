import type { Meta, StoryObj } from "@storybook/react-vite";
import { Expo2027BookingPreview } from "../src/components/Expo2027BookingPreview";

const meta: Meta<typeof Expo2027BookingPreview> = {
  title: "Pages/Expo2027BookingPreview",
  component: Expo2027BookingPreview,
  parameters: { layout: "padded" },
  args: {
    benefitStatus: "open",
    remainingSeconds: 600,
    caseStudyConsent: false,
    applicantSlug: "data-entry",
  },
};

export default meta;
type Story = StoryObj<typeof Expo2027BookingPreview>;

export const ConsentChecked: Story = { args: { caseStudyConsent: true } };
export const ConsentUnchecked: Story = { args: { caseStudyConsent: false } };
export const HalfPriceFull: Story = {
  args: { benefitStatus: "full", caseStudyConsent: false },
};
export const HalfPriceEnded: Story = {
  args: { benefitStatus: "expired", caseStudyConsent: false },
};
