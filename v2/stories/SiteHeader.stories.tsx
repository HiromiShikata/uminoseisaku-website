import type { Meta, StoryObj } from "@storybook/react-vite";
import { SiteHeader } from "../src/components/SiteHeader";

const meta: Meta<typeof SiteHeader> = {
  title: "Components/SiteHeader",
  component: SiteHeader,
  parameters: { layout: "fullscreen" },
};

export default meta;
type Story = StoryObj<typeof SiteHeader>;

export const Default: Story = {};

export const LogoOnly: Story = {
  args: { logoOnly: true },
};

export const WithPublicArticles: Story = {
  args: { publicWorks: true, publicNews: true },
};
