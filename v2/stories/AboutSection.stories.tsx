import type { Meta, StoryObj } from "@storybook/react-vite";
import { AboutSection } from "../src/components/AboutSection";

const meta: Meta<typeof AboutSection> = {
  title: "Components/AboutSection",
  component: AboutSection,
  parameters: {
    layout: "fullscreen",
  },
};

export default meta;
type Story = StoryObj<typeof AboutSection>;

export const Default: Story = {
  args: {
    sectionTitle: "About Us",
    features: [
      {
        title: "Art Of Coding",
        description:
          "海野制作では、美しいアーキテクチャと、丁寧に考え抜いて整理されたコードを大切にしています。",
        imageSrc: "/img/500x500/01.jpg",
        imageAlt:
          "ゴールデンゲートブリッジの前でピースサインを掲げる二人の人物",
      },
      {
        title: "Clean Design",
        description:
          "ユーザー体験を最優先に、シンプルで直感的なインターフェースを設計します。機能美を追求したプロダクトを届けます。",
        imageSrc: "/img/500x500/02.jpg",
        imageAlt:
          "キーボード、ノート、腕時計、コーヒーカップが整然と並ぶデスクで作業する手元",
      },
      {
        title: "Amazing Support",
        description:
          "プロジェクト終了後もサポートを継続します。技術的な課題解決から成長戦略まで、長期的なパートナーとして伴走します。",
        imageSrc: "/img/500x500/03.jpg",
        imageAlt:
          "ヘルメットを被り眼鏡をかけた作業者が壁の電気設備を丁寧に取り付ける様子",
      },
    ],
  },
};
