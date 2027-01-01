import type { Meta, StoryObj } from "@storybook/react-vite";
import { SiteFooter } from "../src/components/SiteFooter";

const meta: Meta<typeof SiteFooter> = {
  title: "Components/SiteFooter",
  component: SiteFooter,
  parameters: { layout: "fullscreen" },
};

export default meta;
type Story = StoryObj<typeof SiteFooter>;

export const Default: Story = {};

export const WithoutLinks: Story = {
  args: { footerLinks: [] },
};

export const WithPublicArticles: Story = {
  args: { publicWorks: true, publicNews: true },
};
