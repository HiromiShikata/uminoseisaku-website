import type { Meta, StoryObj } from "@storybook/react-vite";
import { ConsultationCallout } from "../src/components/ConsultationCallout";

const meta = {
  title: "Article/ConsultationCallout",
  component: ConsultationCallout,
} satisfies Meta<typeof ConsultationCallout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
