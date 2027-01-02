import type { Meta, StoryObj } from "@storybook/react-vite";
import { LanguageSwitcher } from "../src/components/LanguageSwitcher";
import { languageSwitcherLinks } from "../src/components/LanguageSwitcher.fixtures";

const meta: Meta<typeof LanguageSwitcher> = {
  title: "Components/LanguageSwitcher",
  component: LanguageSwitcher,
  parameters: { layout: "padded" },
};

export default meta;
type Story = StoryObj<typeof LanguageSwitcher>;

export const JapaneseCurrent: Story = {
  args: {
    currentLanguage: { menuName: "日本語", htmlLang: "ja" },
    links: languageSwitcherLinks("ja"),
  },
};

export const RussianCurrent: Story = {
  args: {
    currentLanguage: { menuName: "Русский", htmlLang: "ru" },
    links: languageSwitcherLinks("ru"),
  },
};

export const MenuOpenAt390px: Story = {
  args: {
    currentLanguage: { menuName: "日本語", htmlLang: "ja" },
    links: languageSwitcherLinks("ja"),
  },
  decorators: [
    (Story) => (
      <div style={{ width: 390 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    canvasElement.querySelector("summary")?.click();
  },
};
