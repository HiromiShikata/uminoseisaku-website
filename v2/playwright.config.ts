import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT ?? 4173);
const siteDirectory = process.env.UMINO_PLAYWRIGHT_SITE_DIRECTORY ?? "../_site";

export default defineConfig({
  fullyParallel: true,
  testDir: "./e2e",
  testIgnore:
    process.env.UMINO_PLAYWRIGHT_ARTICLES_ON === "1"
      ? []
      : ["**/article-pages-flag-on.spec.ts"],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    ...devices["Desktop Chrome"],
    launchOptions: {
      args: [
        "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost",
      ],
    },
  },
  webServer: {
    command: `python3 -m http.server ${port} --bind 127.0.0.1 --directory ${siteDirectory}`,
    url: `http://127.0.0.1:${port}/about.html`,
    reuseExistingServer: !process.env.CI,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
