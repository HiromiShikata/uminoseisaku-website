import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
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

const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
  JSDOM: new (html: string) => {
    window: {
      document: Document;
    };
  };
};

vi.setConfig({ testTimeout: 360000, hookTimeout: 360000 });

const v2Directory = resolve(import.meta.dirname, "..");
const docsDirectory = resolve(v2Directory, "../docs");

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

const robotsMetasOf = (html: string) => {
  const document = new JSDOM(html).window.document;
  return [...document.querySelectorAll('meta[name="robots"]')].map((meta) => ({
    content: meta.getAttribute("content"),
    element: meta,
  }));
};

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
      mkdirSync(join(temporaryRoot, "docs/private/nested"), {
        recursive: true,
      });
      writeFileSync(
        join(temporaryRoot, "docs/private/nested/document-fixture.html"),
        "<html><head><title>Fixture</title></head><body>Fixture</body></html>",
      );
      const robotsAttributeFixture =
        '<html><head><meta data-value=">" name="robots" content="index,follow"><title>Fixture</title></head><body>Fixture</body></html>';
      const scriptAndCommentFixture =
        '<html><head><!--keep this comment--><script>const text = "</head>";</script><title>Fixture</title></head><body>Fixture</body></html>';
      writeFileSync(
        join(temporaryRoot, "docs/private/robots-attribute-fixture.html"),
        robotsAttributeFixture,
      );
      writeFileSync(
        join(temporaryRoot, "docs/private/script-comment-fixture.html"),
        scriptAndCommentFixture,
      );

      const buildOutput = runBuild(temporaryV2Directory);
      expect(buildOutput).not.toMatch(/status=(?!0\b)\d+/);

      const outputDirectory = join(temporaryRoot, "_site");
      for (const relativePath of [
        "private/source-fixture.html",
        "private/declared-fixture.html",
        "private/document-fixture.html",
        "private/nested/document-fixture.html",
        "private/robots-attribute-fixture.html",
        "private/script-comment-fixture.html",
      ]) {
        const outputPath = join(outputDirectory, relativePath);
        expect(existsSync(outputPath), relativePath).toBe(true);
        const robotsMetas = robotsMetasOf(readFileSync(outputPath, "utf8"));
        expect(robotsMetas, relativePath).toHaveLength(1);
        expect(robotsMetas[0].content, relativePath).toBe("noindex");
      }

      const scriptCommentDocument = new JSDOM(
        readFileSync(
          join(outputDirectory, "private/script-comment-fixture.html"),
          "utf8",
        ),
      ).window.document;
      expect(scriptCommentDocument.querySelector("script")?.textContent).toBe(
        'const text = "</head>";',
      );
      const commentWalker = scriptCommentDocument.createTreeWalker(
        scriptCommentDocument,
        128,
      );
      const commentTexts: string[] = [];
      let commentNode = commentWalker.nextNode();
      while (commentNode !== null) {
        commentTexts.push(commentNode.textContent ?? "");
        commentNode = commentWalker.nextNode();
      }
      expect(commentTexts).toContain("keep this comment");

      const outsideHtml = readFileSync(
        join(outputDirectory, "outside-fixture.html"),
        "utf8",
      );
      expect(robotsMetasOf(outsideHtml)).toHaveLength(1);
      expect(robotsMetasOf(outsideHtml)[0].content).toBe("index,follow");
    } finally {
      rmSync(temporaryRoot, { recursive: true, force: true });
    }
  });

  it("fails the build and names every non-HTML private file", () => {
    const temporaryRoot = mkdtempSync(join(tmpdir(), "private-pages-build-"));
    try {
      const temporaryV2Directory = buildFixture(temporaryRoot);
      const forbiddenPrivateFiles = [
        "private/assets/blocked.png",
        "private/data/blocked.csv",
        "private/nested/blocked.txt",
        "private/documents/blocked.pdf",
        "private/no-extension",
        "private/nested/page.htm",
      ];
      for (const relativePath of forbiddenPrivateFiles) {
        const filePath = join(temporaryRoot, "docs", relativePath);
        mkdirSync(join(filePath, ".."), { recursive: true });
        writeFileSync(filePath, "fixture");
      }

      const buildOutput = runBuild(temporaryV2Directory);

      for (const relativePath of forbiddenPrivateFiles) {
        expect(buildOutput).toContain(relativePath);
      }
      expect(buildOutput).toMatch(/status=(?!0\b)\d+/);
    } finally {
      rmSync(temporaryRoot, { recursive: true, force: true });
    }
  });
});
