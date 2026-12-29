import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 360000, hookTimeout: 360000 });

const v2Directory = resolve(import.meta.dirname, "..");
const docsDirectory = resolve(v2Directory, "../docs");
const robotsMetaPattern =
  /<meta\b(?=[^>]*\bname=["']robots["'])(?=[^>]*\bcontent=["'][^"']*["'])[^>]*>/gi;

const buildFixture = (temporaryRoot: string): string => {
  const temporaryV2Directory = join(temporaryRoot, "v2");
  cpSync(v2Directory, temporaryV2Directory, {
    recursive: true,
    filter: (sourcePath) => !sourcePath.endsWith("/node_modules"),
  });
  cpSync(docsDirectory, join(temporaryRoot, "docs"), { recursive: true });
  symlinkSync(
    join(v2Directory, "node_modules"),
    join(temporaryV2Directory, "node_modules"),
  );
  return temporaryV2Directory;
};

const runBuild = (temporaryV2Directory: string): string => {
  try {
    return execFileSync(
      join(temporaryV2Directory, "node_modules/.bin/astro"),
      ["build"],
      {
        cwd: temporaryV2Directory,
        env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "true" },
        encoding: "utf8",
        maxBuffer: 10 * 1024 * 1024,
      },
    );
  } catch (error) {
    const buildError = error as {
      stdout?: string;
      stderr?: string;
      status?: number;
    };
    return `${buildError.stdout ?? ""}${buildError.stderr ?? ""}\nstatus=${buildError.status ?? ""}`;
  }
};

const robotsMetasOf = (html: string): string[] =>
  [...html.matchAll(robotsMetaPattern)].map((match) => match[0]);

describe("private page build policy", () => {
  it("adds one noindex meta to private source and public document HTML while preserving an outside page", () => {
    const temporaryRoot = mkdtempSync(join(tmpdir(), "private-pages-build-"));
    try {
      const temporaryV2Directory = buildFixture(temporaryRoot);
      mkdirSync(join(temporaryV2Directory, "src/pages/private"), {
        recursive: true,
      });
      mkdirSync(join(temporaryRoot, "docs/private"), { recursive: true });
      writeFileSync(
        join(temporaryV2Directory, "src/pages/private/source-fixture.astro"),
        "<html><head><title>Fixture</title></head><body>Fixture</body></html>",
      );
      writeFileSync(
        join(temporaryV2Directory, "src/pages/private/declared-fixture.astro"),
        '<html><head><meta name="robots" content="index,follow"><title>Fixture</title></head><body>Fixture</body></html>',
      );
      writeFileSync(
        join(temporaryV2Directory, "src/pages/outside-fixture.astro"),
        '<html><head><meta name="robots" content="index,follow"><title>Fixture</title></head><body>Fixture</body></html>',
      );
      writeFileSync(
        join(temporaryRoot, "docs/private/document-fixture.html"),
        "<html><head><title>Fixture</title></head><body>Fixture</body></html>",
      );
      writeFileSync(
        join(temporaryRoot, "docs/private/document-fixture.htm"),
        "<html><head><title>Fixture</title></head><body>Fixture</body></html>",
      );

      runBuild(temporaryV2Directory);

      const outputDirectory = join(temporaryRoot, "_site");
      for (const relativePath of [
        "private/source-fixture.html",
        "private/declared-fixture.html",
        "private/document-fixture.html",
        "private/document-fixture.htm",
      ]) {
        const outputPath = join(outputDirectory, relativePath);
        expect(existsSync(outputPath), relativePath).toBe(true);
        const robotsMetas = robotsMetasOf(readFileSync(outputPath, "utf8"));
        expect(robotsMetas, relativePath).toHaveLength(1);
        expect(robotsMetas[0]).toMatch(
          /^<meta\s+name=["']robots["']\s+content=["']noindex["']\s*\/?>$/i,
        );
      }

      const outsideHtml = readFileSync(
        join(outputDirectory, "outside-fixture.html"),
        "utf8",
      );
      expect(robotsMetasOf(outsideHtml)).toEqual([
        '<meta name="robots" content="index,follow">',
      ]);
    } finally {
      rmSync(temporaryRoot, { recursive: true, force: true });
    }
  });

  it("fails the build and names private files with forbidden document extensions", () => {
    const temporaryRoot = mkdtempSync(join(tmpdir(), "private-pages-build-"));
    try {
      const temporaryV2Directory = buildFixture(temporaryRoot);
      mkdirSync(join(temporaryRoot, "docs/private"), { recursive: true });
      for (const fileName of ["blocked.PDF", "blocked.DOCX", "blocked.zip"]) {
        writeFileSync(join(temporaryRoot, "docs/private", fileName), "fixture");
      }

      const buildOutput = runBuild(temporaryV2Directory);

      expect(buildOutput).toContain("blocked.PDF");
      expect(buildOutput).toContain("blocked.DOCX");
      expect(buildOutput).toContain("blocked.zip");
      expect(buildOutput).toMatch(/status=(?!0\b)\d+/);
    } finally {
      rmSync(temporaryRoot, { recursive: true, force: true });
    }
  });
});
