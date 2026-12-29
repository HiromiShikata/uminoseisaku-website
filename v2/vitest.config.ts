import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    env: { ASTRO_TELEMETRY_DISABLED: "true" },
    environment: "jsdom",
    globals: true,
    testTimeout: 60000,
    hookTimeout: 300000,
    pool: "forks",
    maxWorkers: 1,
    setupFiles: ["./vitest.setup.ts"],
    globalSetup: ["./vitest.global-setup.ts"],
    exclude: ["node_modules/**", "e2e/**"],
  },
});
