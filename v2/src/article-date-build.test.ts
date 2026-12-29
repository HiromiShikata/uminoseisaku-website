import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
  existsSync,
} from "node:fs";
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

const buildWithDate = (
  publishDate: string,
): { succeeded: boolean; output: string } => {
  const contentRoot = mkdtempSync(
    join(tmpdir(), "umino-article-date-content-"),
  );
  const outputRoot = mkdtempSync(
    resolve(packageRoot, "..", "_site-date-test-"),
  );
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
    return { succeeded: true, output: "" };
  } catch (error) {
    const buildError = error as {
      message?: string;
      stderr?: Buffer;
      stdout?: Buffer;
    };
    return {
      succeeded: false,
      output: [
        buildError.message ?? "",
        buildError.stdout?.toString() ?? "",
        buildError.stderr?.toString() ?? "",
      ].join("\n"),
    };
  } finally {
    rmSync(contentRoot, { recursive: true, force: true });
    rmSync(outputRoot, { recursive: true, force: true });
  }
};

const buildWithMissingArticleDirectories = (
  articlesEnabled: boolean,
): [string | undefined, string | undefined] => {
  const contentRoot = mkdtempSync(
    join(tmpdir(), "umino-missing-article-content-"),
  );
  const outputRoot = mkdtempSync(
    resolve(packageRoot, "..", "_site-date-test-"),
  );
  try {
    const environment: NodeJS.ProcessEnv = {
      ...process.env,
      ASTRO_TELEMETRY_DISABLED: "1",
      UMINO_ARTICLE_CONTENT_ROOT: contentRoot,
    };
    if (articlesEnabled) {
      environment.UMINO_ARTICLES_ENABLED = "true";
    } else {
      delete environment.UMINO_ARTICLES_ENABLED;
    }
    execFileSync("npm", ["run", "build", "--", "--outDir", outputRoot], {
      cwd: packageRoot,
      env: environment,
      stdio: "pipe",
      timeout: 120000,
    });
    return [
      existsSync(join(outputRoot, "works", "index.html"))
        ? readFileSync(join(outputRoot, "works", "index.html"), "utf8")
        : undefined,
      existsSync(join(outputRoot, "news", "index.html"))
        ? readFileSync(join(outputRoot, "news", "index.html"), "utf8")
        : undefined,
    ];
  } finally {
    rmSync(contentRoot, { recursive: true, force: true });
    rmSync(outputRoot, { recursive: true, force: true });
  }
};

describe("article date build", () => {
  it("accepts an unquoted valid YAML date", () => {
    expect(buildWithDate("2026-01-05").succeeded).toBe(true);
  });

  it.each(['"2026-02-30"', "2026-02-30"])(
    "rejects nonexistent date %s during a build",
    (publishDate) => {
      const buildResult = buildWithDate(publishDate);
      expect(buildResult.succeeded).toBe(false);
      expect(buildResult.output).toMatch(/publishDate|2026-02-30/);
    },
  );

  it("builds with missing article directories for both article flag states", () => {
    for (const articlesEnabled of [false, true]) {
      const [worksOutput, newsOutput] =
        buildWithMissingArticleDirectories(articlesEnabled);
      if (articlesEnabled) {
        expect(worksOutput).toContain('data-article-list-state="empty"');
        expect(newsOutput).toContain('data-article-list-state="empty"');
      } else {
        expect(worksOutput).toBeUndefined();
        expect(newsOutput).toBeUndefined();
      }
    }
  });
});
