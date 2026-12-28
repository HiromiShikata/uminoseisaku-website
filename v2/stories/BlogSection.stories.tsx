import type { Meta, StoryObj } from "@storybook/react-vite";
import { BlogSection } from "../src/components/BlogSection";
import { BlogPostCard } from "../src/components/BlogPostCard";

const meta: Meta<typeof BlogSection> = {
  title: "Components/BlogSection",
  component: BlogSection,
  parameters: {
    layout: "fullscreen",
  },
};

export default meta;
type Story = StoryObj<typeof BlogSection>;

export const Default: Story = {
  render: () => (
    <BlogSection sectionTitle="Blog">
      <BlogPostCard date="2026-05-09" title="ご挨拶">
        <p>海野制作株式会社です。</p>
        <p>創業から8年一貫してソフトウェア開発を行ってきました。</p>
        <p>お客様のアイデアを形にするお手伝いをいたします。</p>
      </BlogPostCard>
    </BlogSection>
  ),
};
