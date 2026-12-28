import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../stories/**/*.stories.@(ts|tsx)"],
  addons: [],
  features: {
    docgenServer: false,
  },
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  staticDirs: [{ from: "../../docs/img", to: "/img" }],
  typescript: {
    reactDocgen: false,
  },
};

export default config;
