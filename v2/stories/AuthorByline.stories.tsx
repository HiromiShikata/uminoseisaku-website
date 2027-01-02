import type { Meta, StoryObj } from "@storybook/react-vite";
import { AuthorByline } from "../src/components/AuthorByline";

const meta = {
  title: "Article/AuthorByline",
  component: AuthorByline,
  args: { name: "架空の著者", title: "架空の肩書き" },
} satisfies Meta<typeof AuthorByline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithoutProfileLink: Story = {};

export const WithProfileLink: Story = {
  args: { href: "/blog/fictional-profile/" },
};
