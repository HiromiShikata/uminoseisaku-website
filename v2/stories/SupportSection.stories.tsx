import type { Meta, StoryObj } from "@storybook/react-vite";
import { SupportSection } from "../src/components/SupportSection";

const meta: Meta<typeof SupportSection> = {
  title: "Components/SupportSection",
  component: SupportSection,
  parameters: {
    layout: "fullscreen",
  },
};

export default meta;
type Story = StoryObj<typeof SupportSection>;

export const Default: Story = {
  args: {
    sectionTitle: "プロジェクトのご支援",
    plans: [
      {
        title: "自動テスト・CI導入",
        description: "プロジェクトに自動テスト環境とCI環境を導入いたします。",
        steps: [
          "現状の分析",
          "FW、ツールの選定",
          "認証テスト作成",
          "典型的な機能4ケースのテスト作成",
          "CI設定ファイル作成",
          "CI上での動作確認・環境調整",
        ],
        notes: "※自動デプロイは含みません。別途お問い合わせください。",
      },
      {
        title: "Gmailのラベル付け替えツール導入",
        description:
          "Gmailのラベルの付け替え、アーカイブ、受信トレイへの差し戻しを自動で行うことで、GmailをToDoリストとして使いやすくできます。スクリプトは無料でお渡ししております。Google Apps Scriptとプログラミングの知識が必要です。ご自身でのセットアップが難しい場合は、お手伝いいたします。",
        steps: [
          "どのようにお使いになりたいかを、簡単にヒアリングいたします。",
          "簡単なカスタマイズで対応できる場合は、その場で修正いたします。",
          "オンラインで、お客様とご一緒に導入作業を進めます。",
          "動作をご確認いただけましたら、導入完了です。",
        ],
        notes: null,
      },
    ],
  },
};
