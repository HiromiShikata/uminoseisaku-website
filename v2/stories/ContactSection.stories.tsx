import type { Meta, StoryObj } from "@storybook/react-vite";
import { ContactSection } from "../src/components/ContactSection";

const meta: Meta<typeof ContactSection> = {
  title: "Components/ContactSection",
  component: ContactSection,
  parameters: {
    layout: "fullscreen",
  },
};

export default meta;
type Story = StoryObj<typeof ContactSection>;

export const Default: Story = {
  args: {
    sectionTitle: "Contact",
    email: "info@uminoseisaku.com",
    description:
      "プロジェクトについてのご相談、お問い合わせはメールにてお気軽にどうぞ。",
    offices: [
      { name: "Head Office", location: "南青山" },
      { name: "Operation", location: "六本木" },
    ],
    googleMapsEmbedUrl:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3241.489093143614!2d139.71519931525!3d35.66657998019958!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x60188b7b5a59b2c7%3A0x20d7b30f99e3e9d6!2z5Y2X6Z2S5bGx!5e0!3m2!1sja!2sjp!4v1622000000000!5m2!1sja!2sjp",
  },
};
