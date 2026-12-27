import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const buildDirectory = resolve(__dirname, "..");
const aboutPage = resolve(buildDirectory, "_site", "about.html");
const mapsKey = "TEST_MAPS_KEY_0000000000000000000000";

describe("Google Maps build key", () => {
  it("injects GOOGLE_MAPS_API_KEY into the built about page", () => {
    execFileSync("npx", ["astro", "build"], {
      cwd: buildDirectory,
      env: { ...process.env, GOOGLE_MAPS_API_KEY: mapsKey },
      stdio: "pipe",
      timeout: 300000,
    });

    expect(readFileSync(aboutPage, "utf8")).toContain(
      `https://maps.googleapis.com/maps/api/js?key=${mapsKey}`,
    );
  });
});
