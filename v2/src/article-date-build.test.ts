import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const packageRoot = resolve(__dirname, "..");

const writeArticle = (root: string, publishDate: string): void => {
  const worksRoot = join(root, "works");
  const newsRoot = join(root, "news");
  mkdirSync(worksRoot);
  mkdirSync(newsRoot);
  writeFileSync(
    join(worksRoot, "date-fixture.md"),
    `---\ntitle: Date fixture\nsummary: Date fixture summary\npublishDate: ${publishDate}\n---\n\nDate fixture body.\n`,
  );
  writeFileSync(
    join(newsRoot, "date-fixture.md"),
    `---\ntitle: News date fixture\nsummary: News date fixture summary\npublishDate: ${publishDate}\n---\n\nNews date fixture body.\n`,
  );
};

const buildWithDate = (publishDate: string): boolean => {
  const contentRoot = mkdtempSync(
    join(tmpdir(), "umino-article-date-content-"),
  );
  const outputRoot = mkdtempSync(join(tmpdir(), "umino-article-date-output-"));
  try {
    writeArticle(contentRoot, publishDate);
    execFileSync("npm", ["run", "build", "--", "--outDir", outputRoot], {
      cwd: packageRoot,
      env: {
        ...process.env,
        ASTRO_TELEMETRY_DISABLED: "1",
        UMINO_ARTICLES_ENABLED: "true",
        UMINO_ARTICLE_CONTENT_ROOT: contentRoot,
      },
      stdio: "pipe",
      timeout: 120000,
    });
    return true;
  } catch {
    return false;
  } finally {
    rmSync(contentRoot, { recursive: true, force: true });
    rmSync(outputRoot, { recursive: true, force: true });
  }
};

describe("article date build", () => {
  it("accepts an unquoted valid YAML date", () => {
    expect(buildWithDate("2026-01-05")).toBe(true);
  });

  it.each(['"2026-02-30"', "2026-02-30"])(
    "rejects nonexistent date %s during a build",
    (publishDate) => {
      expect(buildWithDate(publishDate)).toBe(false);
    },
  );
});
