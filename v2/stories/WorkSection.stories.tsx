import type { Meta, StoryObj } from "@storybook/react-vite";
import { WorkSection } from "../src/components/WorkSection";

const meta: Meta<typeof WorkSection> = {
  title: "Components/WorkSection",
  component: WorkSection,
  parameters: {
    layout: "fullscreen",
  },
};

export default meta;
type Story = StoryObj<typeof WorkSection>;

export const Default: Story = {
  args: {
    sectionTitle: "Work with",
    subtitle: "We love modern, smart, intelligent systems.",
    logos: [
      { src: "/v2/tech-logos/github.png", alt: "GitHub" },
      { src: "/v2/tech-logos/typescript.svg", alt: "TypeScript" },
      { src: "/v2/tech-logos/react.svg", alt: "React" },
      { src: "/v2/tech-logos/docker.png", alt: "Docker" },
      { src: "/v2/tech-logos/kubernetes.svg", alt: "Kubernetes" },
      { src: "/v2/tech-logos/terraform.svg", alt: "Terraform" },
      { src: "/v2/tech-logos/lambda.png", alt: "AWS Lambda" },
      { src: "/v2/tech-logos/mysql.png", alt: "MySQL" },
    ],
  },
};
