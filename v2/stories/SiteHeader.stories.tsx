import type { Meta, StoryObj } from "@storybook/react-vite";
import { SiteHeader } from "../src/components/SiteHeader";

const meta: Meta<typeof SiteHeader> = {
  title: "Components/SiteHeader",
  component: SiteHeader,
  parameters: {
    layout: "fullscreen",
  },
};

export default meta;
type Story = StoryObj<typeof SiteHeader>;

export const Default: Story = {
  args: {
    navigationItems: [
      { label: "Home", href: "#home" },
      { label: "About", href: "#about" },
      { label: "Pricing", href: "#pricing" },
      { label: "Work with", href: "#work" },
      { label: "Contact", href: "#contact" },
    ],
  },
};
