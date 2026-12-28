import type { Meta, StoryObj } from "@storybook/react-vite";
import { HeroSection } from "../src/components/HeroSection";

const meta: Meta<typeof HeroSection> = {
  title: "Components/HeroSection",
  component: HeroSection,
  parameters: {
    layout: "fullscreen",
  },
};

export default meta;
type Story = StoryObj<typeof HeroSection>;

export const Default: Story = {
  args: {
    subtitle: "UMINO Seisaku Inc.",
    slides: [
      {
        imagePath: "/v2/img/1920x1080/01.jpg",
        title: "Hi-Tech Design",
        description:
          "We support your business strategy by information technology.",
      },
      {
        imagePath: "/v2/img/1920x1080/02.jpg",
        title: "Hi-Tech Design",
        description:
          "We support your business strategy by information technology.",
      },
    ],
  },
};
