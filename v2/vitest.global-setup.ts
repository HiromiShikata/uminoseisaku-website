import { execFileSync } from "node:child_process";

export default function globalSetup(): void {
  const environment = {
    ...process.env,
    GOOGLE_MAPS_API_KEY:
      process.env.GOOGLE_MAPS_API_KEY || "TEST_MAPS_KEY_0000000000000000000000",
  };
  process.env.NODE_OPTIONS = [
    process.env.NODE_OPTIONS,
    "--max-old-space-size=4096",
  ]
    .filter(Boolean)
    .join(" ");
  execFileSync("npx", ["astro", "build"], {
    cwd: import.meta.dirname,
    timeout: 300000,
    env: environment,
    stdio: "pipe",
  });
}
