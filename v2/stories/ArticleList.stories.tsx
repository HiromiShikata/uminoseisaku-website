import type { Meta, StoryObj } from "@storybook/react-vite";
import { ArticleList } from "../src/components/ArticleList";
import type { ListedArticle } from "../src/article-listing";

const items: ListedArticle[] = [
  {
    kind: "press",
    id: "fictional-press",
    title: "架空のプレスリリース",
    publishDate: "2026-02-01",
    url: "/press/fictional-press/",
  },
  {
    kind: "news",
    id: "fictional-news",
    title: "架空のお知らせ",
    publishDate: "2026-01-20",
    url: "/news/fictional-news/",
  },
  {
    kind: "works",
    id: "fictional-work",
    title: "架空の実績",
    publishDate: "2026-01-10",
    url: "/works/fictional-work/",
  },
  {
    kind: "blog",
    id: "fictional-blog",
    title: "架空の技術ブログ",
    publishDate: "2026-01-05",
    url: "/blog/fictional-blog/",
  },
];

const meta: Meta<typeof ArticleList> = {
  title: "Components/ArticleList",
  component: ArticleList,
};

export default meta;
type Story = StoryObj<typeof ArticleList>;

export const MixedKinds: Story = {
  args: { items, showKind: true },
};

export const PressOnly: Story = {
  args: { items: items.filter((item) => item.kind === "press") },
};

export const BlogWithAuthor: Story = {
  args: {
    items: [
      {
        kind: "blog",
        id: "fictional-blog-with-author",
        title: "架空の技術ブログ（著者つき）",
        publishDate: "2026-01-06",
        url: "/blog/fictional-blog-with-author/",
        authorName: "架空の著者",
      },
    ],
  },
};
