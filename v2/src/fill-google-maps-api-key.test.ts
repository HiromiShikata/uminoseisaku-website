import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const repositoryRoot = resolve(__dirname, "..", "..");
const scriptPath = resolve(
  repositoryRoot,
  "pages-build",
  "fill-google-maps-api-key.sh",
);
const placeholder = "__GOOGLE_MAPS_API_KEY__";
const fakeKey = "fake-maps-key-value";

const runScript = (siteDirectory: string, key: string | undefined) => {
  const environment = Object.fromEntries(
    Object.entries(process.env).filter(
      ([name]) => name !== "GOOGLE_MAPS_API_KEY",
    ),
  );
  if (key !== undefined) environment.GOOGLE_MAPS_API_KEY = key;
  return spawnSync("bash", [scriptPath, siteDirectory], {
    encoding: "utf8",
    env: environment,
  });
};

const createSite = (aboutContents: string, extraContents?: string) => {
  const siteDirectory = mkdtempSync(join(tmpdir(), "google-maps-fill-"));
  writeFileSync(join(siteDirectory, "about.html"), aboutContents);
  if (extraContents !== undefined) {
    writeFileSync(join(siteDirectory, "other.html"), extraContents);
  }
  return siteDirectory;
};

describe("Google Maps API key filling", () => {
  it("replaces every placeholder in about.html without changing other bytes", () => {
    const before = `<main>${placeholder}</main>\n<script>${placeholder}</script>`;
    const siteDirectory = createSite(before);

    try {
      const result = runScript(siteDirectory, fakeKey);

      expect(result.status).toBe(0);
      expect(readFileSync(join(siteDirectory, "about.html"), "utf8")).toBe(
        before.replaceAll(placeholder, fakeKey),
      );
      expect(`${result.stdout}${result.stderr}`).not.toContain(fakeKey);
    } finally {
      rmSync(siteDirectory, { recursive: true, force: true });
    }
  });

  it.each([
    { name: "unset", key: undefined },
    { name: "empty", key: "" },
  ])("fails with an unchanged file when the variable is $name", ({ key }) => {
    const before = `<main>${placeholder}</main>`;
    const siteDirectory = createSite(before);

    try {
      const result = runScript(siteDirectory, key);

      expect(result.status).not.toBe(0);
      expect(result.stderr).not.toBe("");
      expect(readFileSync(join(siteDirectory, "about.html"), "utf8")).toBe(
        before,
      );
      expect(`${result.stdout}${result.stderr}`).not.toContain(fakeKey);
    } finally {
      rmSync(siteDirectory, { recursive: true, force: true });
    }
  });

  it("fails when a placeholder remains anywhere under the site directory", () => {
    const aboutBefore = `<main>${placeholder}</main>`;
    const siteDirectory = createSite(
      aboutBefore,
      `<main>${placeholder}</main>`,
    );

    try {
      const result = runScript(siteDirectory, fakeKey);

      expect(result.status).not.toBe(0);
      expect(result.stderr).not.toBe("");
      expect(readFileSync(join(siteDirectory, "about.html"), "utf8")).toBe(
        aboutBefore.replaceAll(placeholder, fakeKey),
      );
      expect(readFileSync(join(siteDirectory, "other.html"), "utf8")).toBe(
        `<main>${placeholder}</main>`,
      );
      expect(`${result.stdout}${result.stderr}`).not.toContain(fakeKey);
    } finally {
      rmSync(siteDirectory, { recursive: true, force: true });
    }
  });
});
