import { execFileSync } from "node:child_process";
import {
  existsSync,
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
const buildTimeout = 300000;

const article = (title: string, publishDate: string, extra = "") =>
  `---\ntitle: ${title}\nsummary: ${title} summary\npublishDate: ${publishDate}\n${extra}---\n\n${title} body.\n`;

const writeContent = (root: string, files: Record<string, string>): void => {
  for (const [path, contents] of Object.entries(files)) {
    const directory = join(root, path.split("/").slice(0, -1).join("/"));
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(root, path), contents);
  }
};

const build = (
  files: Record<string, string>,
): { succeeded: boolean; site?: string; output: string } => {
  const contentRoot = mkdtempSync(join(tmpdir(), "umino-kinds-content-"));
  const outputRoot = mkdtempSync(
    resolve(packageRoot, "..", "_site-kinds-test-"),
  );
  try {
    writeContent(contentRoot, files);
    execFileSync("npm", ["run", "build", "--", "--outDir", outputRoot], {
      cwd: packageRoot,
      env: {
        ...process.env,
        ASTRO_TELEMETRY_DISABLED: "1",
        UMINO_ARTICLES_ENABLED: "true",
        UMINO_ARTICLE_CONTENT_ROOT: contentRoot,
      },
      stdio: "pipe",
      timeout: buildTimeout,
    });
    const read = (path: string): string =>
      existsSync(join(outputRoot, path))
        ? readFileSync(join(outputRoot, path), "utf8")
        : "";
    return {
      succeeded: true,
      output: "",
      site: JSON.stringify({
        press: read("press/index.html"),
        pressFixture: read("press/fictional-press/index.html"),
        pressFuture: read("press/fictional-future/index.html"),
        blog: read("blog/index.html"),
        blogFixture: read("blog/fictional-blog/index.html"),
        news: read("news/index.html"),
        sitemap: read("sitemap.xml"),
        rss: read("rss.xml"),
      }),
    };
  } catch (error) {
    const buildError = error as {
      message?: string;
      stdout?: Buffer;
      stderr?: Buffer;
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

type Site = {
  press: string;
  pressFixture: string;
  pressFuture: string;
  blog: string;
  blogFixture: string;
  news: string;
  sitemap: string;
  rss: string;
};

describe("article kinds build", () => {
  it(
    "lists one file of each kind in its index, the news list, the sitemap and the feed, and hides the future-dated one",
    () => {
      const result = build({
        "news/fictional-news.md": article("Fictional news", "2026-01-04"),
        "works/fictional-work.md": article("Fictional work", "2026-01-03"),
        "press/fictional-press.md": article("Fictional press", "2026-01-05"),
        "press/fictional-future.md": article(
          "Fictional future press",
          "2027-12-31",
        ),
        "blog/fictional-blog.md": article("Fictional blog", "2026-01-06"),
      });
      expect(result.output).toBe("");
      expect(result.succeeded).toBe(true);
      const site = JSON.parse(result.site as string) as Site;

      expect(site.press).toContain("/press/fictional-press/");
      expect(site.press).not.toContain("Fictional future press");
      expect(site.pressFixture).toContain("発表元: 海野制作株式会社");
      expect(site.pressFixture).toContain("contact@uminoseisaku.com");
      expect(site.pressFixture).toContain("本店所在地");
      expect(site.pressFuture).toBe("");
      expect(site.blog).toContain("/blog/fictional-blog/");
      expect(site.blogFixture).toContain("Fictional blog");

      expect(site.news).toContain('data-article-kind="press"');
      expect(site.news).toContain('data-article-kind="news"');
      expect(site.news).toContain('data-article-kind="works"');
      expect(site.news).toContain('data-article-kind="blog"');
      expect(site.news).not.toContain("Fictional future press");
      const kindOrder = [
        ...site.news.matchAll(/data-article-kind="(\w+)"/g),
      ].map((match) => match[1]);
      expect(kindOrder).toEqual(["blog", "press", "news", "works"]);

      expect(site.sitemap).toContain("https://uminoseisaku.com/press/");
      expect(site.sitemap).toContain(
        "https://uminoseisaku.com/press/fictional-press/",
      );
      expect(site.sitemap).toContain("https://uminoseisaku.com/blog/");
      expect(site.sitemap).toContain(
        "https://uminoseisaku.com/blog/fictional-blog/",
      );
      expect(site.sitemap).not.toContain("fictional-future");

      expect(site.rss).toContain(
        "https://uminoseisaku.com/press/fictional-press/",
      );
      expect(site.rss).toContain(
        "https://uminoseisaku.com/blog/fictional-blog/",
      );
      expect(site.rss).not.toContain("fictional-future");
    },
    buildTimeout + 60000,
  );

  it(
    "keeps /blog/ out of the sitemap and shows the press contact while there are no releases",
    () => {
      const result = build({
        "news/fictional-news.md": article("Fictional news", "2026-01-04"),
      });
      expect(result.succeeded).toBe(true);
      const site = JSON.parse(result.site as string) as Site;
      expect(site.press).toContain("contact@uminoseisaku.com");
      expect(site.press).toContain("本店所在地");
      expect(site.press).not.toContain('data-article-list-state="empty"');
      expect(site.sitemap).toContain("https://uminoseisaku.com/press/");
      expect(site.sitemap).not.toContain("https://uminoseisaku.com/blog/");
    },
    buildTimeout + 60000,
  );

  it(
    "fails the build when a press release is missing its summary",
    () => {
      const result = build({
        "press/fictional-broken.md": `---\ntitle: Broken press\npublishDate: "2026-01-05"\n---\n\nBody.\n`,
      });
      expect(result.succeeded).toBe(false);
    },
    buildTimeout + 60000,
  );
});
