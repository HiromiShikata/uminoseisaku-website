import type { Meta, StoryObj } from "@storybook/react-vite";
import { PortfolioSection } from "../src/components/PortfolioSection";
import { portfolioItems } from "../src/portfolio-items";

const meta: Meta<typeof PortfolioSection> = {
  title: "Components/PortfolioSection",
  component: PortfolioSection,
  parameters: {
    layout: "fullscreen",
  },
};

export default meta;
type Story = StoryObj<typeof PortfolioSection>;

export const Default: Story = {
  args: {
    sectionTitle: "Portfolio",
    subtitle:
      "発注者が「この会社に頼めば完成品が返ってくる」と判断できる実績をご紹介します。",
    items: portfolioItems,
  },
};
