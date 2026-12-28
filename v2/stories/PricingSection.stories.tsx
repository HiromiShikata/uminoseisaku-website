import type { Meta, StoryObj } from "@storybook/react-vite";
import { PricingSection } from "../src/components/PricingSection";

const meta: Meta<typeof PricingSection> = {
  title: "Components/PricingSection",
  component: PricingSection,
  parameters: {
    layout: "fullscreen",
  },
};

export default meta;
type Story = StoryObj<typeof PricingSection>;

export const Default: Story = {
  args: {
    sectionTitle: "Pricing",
    plans: [
      {
        name: "Starter Kit",
        price: "¥100,000",
        description:
          "MVPの検証ができるシステムを構築します。エンジニアが在籍しておらず、資本金が200万円以下のスタートアップ企業に限り、お受けしております。",
        features: [
          "MVPの定義サポート",
          "簡易的なデザイン",
          "すぐに動かせるシステム",
        ],
        highlighted: false,
      },
      {
        name: "Professional",
        price: "¥550,000",
        description:
          "1ヶ月以内にMVPの検証ができるシステムを構築します。現在、新規のご依頼については、お待ちいただいております。",
        features: [
          "MVP定義サポート",
          "簡易的なデザイン",
          "すぐに動かせるシステム",
        ],
        highlighted: true,
      },
      {
        name: "Advanced",
        price: "¥1,756,000~",
        description:
          "開発チームへの参画、製品版デザインへの対応、技術的な課題解決やパフォーマンスチューニング、アーキテクチャのご提案など、ご希望に合わせて対応します。",
        features: [
          "開発環境構築サポート",
          "モデリング・設計",
          "製品版システム構築",
          "技術的課題解決・チューニング",
        ],
        highlighted: false,
      },
    ],
  },
};
