import type { Meta, StoryObj } from "@storybook/react-vite";
import { BlogPostCard } from "../src/components/BlogPostCard";

const meta: Meta<typeof BlogPostCard> = {
  title: "Components/BlogPostCard",
  component: BlogPostCard,
  parameters: {
    layout: "padded",
  },
};

export default meta;
type Story = StoryObj<typeof BlogPostCard>;

export const Default: Story = {
  render: () => (
    <BlogPostCard date="2026-05-09" title="ご挨拶">
      <p>海野制作株式会社です。</p>
      <p>創業から8年一貫してソフトウェア開発を行ってきました。</p>
      <p>お客様のアイデアを形にするお手伝いをいたします。</p>
    </BlogPostCard>
  ),
};
