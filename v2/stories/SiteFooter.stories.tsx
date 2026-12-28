import type { Meta, StoryObj } from "@storybook/react-vite";
import { SiteFooter } from "../src/components/SiteFooter";

const meta: Meta<typeof SiteFooter> = {
  title: "Components/SiteFooter",
  component: SiteFooter,
  parameters: {
    layout: "fullscreen",
  },
};

export default meta;
type Story = StoryObj<typeof SiteFooter>;

export const Default: Story = {
  args: {
    footerLinks: [
      { label: "Home", href: "#home" },
      { label: "About", href: "#about" },
      { label: "Pricing", href: "#pricing" },
      { label: "Work with", href: "#work" },
      { label: "Contact", href: "#contact" },
      {
        label: "Subscribe to Our Newsletter",
        href: "mailto:subscribe-request@uminoseisaku.com?subject=Subscribe%20to%20Our%20Newsletter&body=Please%20send%20this%20email%20to%20the%20subscription.%0D%0AThank%20you.",
      },
    ],
  },
};
