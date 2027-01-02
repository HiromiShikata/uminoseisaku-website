import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const packageRoot = resolve(__dirname, "..");
const fixtureRoot = resolve(packageRoot, "test-fixtures/english-article-pairing");
const unpairedFixtureRoot = resolve(
  packageRoot,
  "test-fixtures/english-article-pairing-unpaired",
);

const buildSite = (contentRoot: string) => {
  const outputRoot = mkdtempSync(join(tmpdir(), "umino-article-pairing-output-"));
  try {
    execFileSync("npm", ["run", "build", "--", "--outDir", outputRoot], {
      cwd: packageRoot,
      env: {
        ...process.env,
        ASTRO_TELEMETRY_DISABLED: "1",
        UMINO_ARTICLES_ENABLED: "true",
        UMINO_ARTICLE_CONTENT_ROOT: contentRoot,
      },
      stdio: "pipe",
      timeout: 600000,
    });
    return { outputRoot, succeeded: true, output: "" };
  } catch (error) {
    const buildError = error as { message?: string; stderr?: Buffer; stdout?: Buffer };
    return {
      outputRoot,
      succeeded: false,
      output: [
        buildError.message ?? "",
        buildError.stdout?.toString() ?? "",
        buildError.stderr?.toString() ?? "",
      ].join("\n"),
    };
  }
};

const readBuiltPage = (outputRoot: string, slug: string): string =>
  readFileSync(join(outputRoot, "news", slug, "index.html"), "utf8");

describe("English article pairing build output", () => {
  it("renders English metadata, public alternate links, Japanese lists, sitemap links, and unchanged Japanese pages", () => {
    const result = buildSite(fixtureRoot);
    try {
      expect(result.succeeded, result.output).toBe(true);
      const english = readBuiltPage(result.outputRoot, "fictional-paired-en");
      const japanese = readBuiltPage(result.outputRoot, "fictional-paired-ja");
      const onePublicEnglish = readBuiltPage(
        result.outputRoot,
        "fictional-one-public-en",
      );
      const newsList = readFileSync(join(result.outputRoot, "news", "index.html"), "utf8");
      const sitemap = readFileSync(join(result.outputRoot, "sitemap.xml"), "utf8");

      expect(english).toMatch(/<html[^>]*lang="en"/);
      expect(english).toContain('<meta property="og:locale" content="en_US">');
      expect(english).toContain("January 2, 2026");
      expect(english).toContain("UMINO Seisaku Inc.");
      expect(english).toContain("Contact");
      expect(english).toContain("Back to News");
      expect(english).toContain('href="/news/fictional-paired-ja/"');
      expect(english).toContain('hreflang="ja"');
      expect(english).toContain('hreflang="en"');
      expect(english).toContain('"inLanguage":"en"');
      expect(english).toContain('"@type":"BreadcrumbList"');
      expect(english).toContain('"name":"Home"');
      expect(english).toContain('"name":"News"');
      expect(english).not.toContain('"name":"ホーム"');
      expect(japanese).toContain('href="/news/fictional-paired-en/"');
      expect(japanese).toContain('hreflang="ja"');
      expect(japanese).toContain('hreflang="en"');
      expect(onePublicEnglish).not.toContain("hreflang");
      expect(newsList).toContain("Fictional paired article A");
      expect(newsList).not.toContain("Fictional paired article A in English");
      expect(sitemap).toContain("/news/fictional-paired-en/");
      expect(sitemap).toContain("/news/fictional-paired-ja/");
    } finally {
      rmSync(result.outputRoot, { recursive: true, force: true });
    }
  }, 600000);

  it("keeps a Japanese article without a translation byte-identical to the origin/main build", () => {
    const result = buildSite(unpairedFixtureRoot);
    try {
      expect(result.succeeded, result.output).toBe(true);
      expect(readBuiltPage(result.outputRoot, "fictional-unpaired-ja")).toBe(
        readFileSync(
          join(unpairedFixtureRoot, "expected", "fictional-unpaired-ja.html"),
          "utf8",
        ),
      );
    } finally {
      rmSync(result.outputRoot, { recursive: true, force: true });
    }
  }, 600000);

  it("fails the build when a translation target does not exist", () => {
    const contentRoot = mkdtempSync(join(tmpdir(), "umino-article-pairing-invalid-"));
    mkdirSync(join(contentRoot, "news"));
    writeFileSync(
      join(contentRoot, "news", "fictional-missing-target.md"),
      [
        "---",
        "title: Fictional missing target",
        "summary: Fictional summary for an invalid translation reference.",
        'publishDate: "2026-01-02"',
        "translationOf: fictional-does-not-exist",
        "---",
        "",
        "Fictional invalid article body.",
        "",
      ].join("\n"),
    );
    const result = buildSite(contentRoot);
    try {
      expect(result.succeeded).toBe(false);
      expect(result.output).toMatch(/translationOf|fictional-does-not-exist/);
    } finally {
      rmSync(contentRoot, { recursive: true, force: true });
      rmSync(result.outputRoot, { recursive: true, force: true });
    }
  }, 600000);
});
