import type { Meta, StoryObj } from "@storybook/react-vite";
import { PressContact } from "../src/components/PressContact";
import { pressContact } from "../src/company-profile";

const meta: Meta<typeof PressContact> = {
  title: "Components/PressContact",
  component: PressContact,
};

export default meta;
type Story = StoryObj<typeof PressContact>;

export const Default: Story = {
  args: {
    heading: pressContact.heading,
    organization: pressContact.organization,
    email: pressContact.email,
  },
};
