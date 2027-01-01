import { readdir, readFile } from "node:fs/promises";
import { relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseFrontmatter } from "astro/markdown";
import type { Loader } from "astro/loaders";

const publishDateLine =
  /^publishDate:\s*(?:"([^"]+)"|'([^']+)'|([^\s#]+))\s*(?:#.*)?$/m;

async function markdownFiles(directory: string): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return [];
    }
    throw error;
  }
  const files = await Promise.all(
    entries.map((entry) => {
      const path = resolve(directory, entry.name);
      return entry.isDirectory()
        ? markdownFiles(path)
        : entry.isFile() && entry.name.endsWith(".md")
          ? Promise.resolve([path])
          : Promise.resolve([]);
    }),
  );
  return files.flat();
}

export function articleLoader(base: string): Loader {
  return {
    name: "umino-article-loader",
    async load({ config, parseData, renderMarkdown, store, generateDigest }) {
      const files = await markdownFiles(resolve(base));
      const root = resolve(config.root.pathname);
      const retained = new Set<string>();
      for (const filePath of files) {
        const contents = await readFile(filePath, "utf8");
        const parsed = parseFrontmatter(contents);
        const relativePath = relative(root, filePath).replaceAll("\\", "/");
        const id = relative(resolve(base), filePath)
          .replaceAll("\\", "/")
          .replace(/\.md$/, "");
        const publishDateMatch = parsed.rawFrontmatter.match(publishDateLine);
        const data = publishDateMatch
          ? {
              ...parsed.frontmatter,
              publishDate:
                publishDateMatch[1] ??
                publishDateMatch[2] ??
                publishDateMatch[3],
            }
          : parsed.frontmatter;
        const validatedData = await parseData({
          id,
          data,
          filePath,
        });
        const rendered = await renderMarkdown(parsed.content, {
          fileURL: pathToFileURL(filePath),
        });
        store.set({
          id,
          data: validatedData,
          body: parsed.content,
          filePath: relativePath,
          digest: generateDigest(contents),
          rendered,
          assetImports: rendered.metadata?.imagePaths,
        });
        retained.add(id);
      }
      for (const id of store.keys()) {
        if (!retained.has(id)) store.delete(id);
      }
    },
  };
}
