import { execFileSync } from "node:child_process";

export default function globalSetup(): void {
  process.env.NODE_OPTIONS = [
    process.env.NODE_OPTIONS,
    "--max-old-space-size=4096",
  ]
    .filter(Boolean)
    .join(" ");
  const environment = {
    ...process.env,
    ASTRO_TELEMETRY_DISABLED: "1",
  };
  execFileSync("npm", ["run", "build:pages"], {
    cwd: import.meta.dirname,
    timeout: 300000,
    env: environment,
    stdio: "pipe",
  });
}
