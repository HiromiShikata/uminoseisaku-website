import type { StorybookConfig } from "@storybook/react-vite";
import { expo2027BookingEnabled } from "../expo2027-booking-flag.mjs";

const isPublishedPagesBuild = process.env.STORYBOOK_PAGES_BUILD === "1";
const stories =
  isPublishedPagesBuild && !expo2027BookingEnabled()
    ? ["../stories/{SiteHeader,SiteFooter}.stories.@(ts|tsx)"]
    : ["../stories/**/*.stories.@(ts|tsx)"];

const config: StorybookConfig = {
  stories,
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
