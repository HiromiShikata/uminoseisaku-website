import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import {
  copyFile,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { enforcePrivatePageBuildPolicy } from "./private-pages-build-policy.mjs";
import { articlePagesEnabled, ARTICLES_ENABLED_ENV } from "./article-flag.mjs";
import {
  aiAgentFailuresReportEnabled,
  AI_AGENT_FAILURES_REPORT_ENABLED_ENV,
} from "./ai-agent-failures-report-flag.mjs";
import { writeSitemapFromBuild } from "./sitemap-build.mjs";
import { fillEmptyDescriptions } from "./meta-description-build.mjs";
import { pageDescriptionFor } from "./page-descriptions.mjs";
import {
  articleOutputPathsWhenDisabled,
  canonicalHrefFor,
  nestedArticleListPath,
  servedPathFor,
} from "./served-routes.mjs";
import { expo2027BookingEnabled } from "./expo2027-booking-flag.mjs";

const outputArgumentIndex = process.argv.indexOf("--outDir");
const requestedOutputDirectory =
  outputArgumentIndex >= 0 ? process.argv[outputArgumentIndex + 1] : undefined;
const buildCacheDirectory = requestedOutputDirectory
  ? resolve(dirname(requestedOutputDirectory), ".uminoseisaku-astro-cache")
  : "./.astro";

const moveTechnologyAndCaseRoutesToTrailingSlash = async (outputRoot) => {
  for (const section of ["technologies", "cases"]) {
    await rename(
      join(outputRoot, `${section}.html`),
      join(outputRoot, section, "index.html"),
    ).catch(async (error) => {
      if (error.code !== "ENOENT") throw error;
    });
    const sectionDirectory = join(outputRoot, section);
    const entries = await readdir(sectionDirectory, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
      if (entry.name === "index.html") continue;
      const slug = entry.name.slice(0, -".html".length);
      await mkdir(join(sectionDirectory, slug), { recursive: true });
      await rename(
        join(sectionDirectory, entry.name),
        join(sectionDirectory, slug, "index.html"),
      );
    }
  }
};

const preserveIndexRoutes = {
  name: "preserve-index-html-routes",
  hooks: {
    "astro:config:setup": ({ injectRoute }) => {
      if (expo2027BookingEnabled()) {
        injectRoute({
          pattern: "/expo2027osaka/book",
          entrypoint: resolve("./src/features/expo2027-booking/index.astro"),
        });
      }
    },
    "astro:build:done": async ({ dir }) => {
      const routes = [
        "data-analysis",
        "expo2026/book",
        "expo2026/giveaway",
        "expo2026/giveaway/B07CBP9FFT",
        "expo2026/giveaway/B0825Y61Y7",
        "expo2026/giveaway/B08V4W9P6K",
        "expo2026/giveaway/B09KR9ZJZT",
        "expo2026/giveaway/B09PMLJ8VN",
        "expo2026/giveaway/B09PMN664N",
        "expo2026/giveaway/B0B8G8TJXL",
        "expo2026/giveaway/B0BR6PVKJV",
        "expo2026/giveaway/B0CY8D7LS5",
        "expo2026/giveaway/B0DF78DF6Q",
        "expo2026/giveaway/B0DNJ9Z9QT",
        "expo2026/giveaway/B0FK39WCG8",
        "expo2026/giveaway/B0FNMMLH4J",
        "expo2026/giveaway/B0G525PDPX",
        "expo2026/giveaway/B0G526QWFG",
        "expo2026/giveaway/B0G69ZRMJW",
        "expo2026/giveaway/B0GX12JQVQ",
        "expo2026",
        "expo2026/it-support",
        "expo2026/letter",
        ...(expo2027BookingEnabled() ? ["expo2027osaka/book"] : []),
        "guide/ai",
        "lp-preview/generative-ai",
        "lp-preview/system-development",
        "lp-preview/system-renewal",
        "lp-preview/thanks/consultation",
        "lp-preview/thanks/download",
        "ma",
        "private/ma",
        "report/ai-agent-failures-2026",
        "termux-app/open",
        "v2",
        "v2/support",
      ];
      for (const route of routes) {
        const source = join(dir.pathname, `${route}.html`);
        const target = join(dir.pathname, route, "index.html");
        await mkdir(join(dir.pathname, route), { recursive: true });
        await rename(source, target);
      }
      await moveTechnologyAndCaseRoutesToTrailingSlash(dir.pathname);
      await mkdir(resolve(process.cwd(), "_site"), { recursive: true });
      await copyFile(
        join(dir.pathname, "about.html"),
        resolve(process.cwd(), "_site/about.html"),
      );
      for (const file of [
        "index.html",
        "lp-preview/assets/umino-ai-agent-development-field-record.html",
      ]) {
        const path = join(dir.pathname, file);
        const output = await readFile(path, "utf8");
        await writeFile(path, output.replace("</header> <", "</header><"));
      }
      await enforcePrivatePageBuildPolicy(dir);
      const generatedHtmlPaths = async (directory, prefix = "") => {
        const entries = await readdir(directory, { withFileTypes: true });
        const paths = [];
        for (const entry of entries) {
          const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
          const absolutePath = join(directory, entry.name);
          if (entry.isDirectory()) {
            paths.push(
              ...(await generatedHtmlPaths(absolutePath, relativePath)),
            );
          } else if (entry.isFile() && entry.name.endsWith(".html")) {
            paths.push({ absolutePath, relativePath });
          }
        }
        return paths;
      };
      for (const page of await generatedHtmlPaths(dir.pathname)) {
        const nestedPath = nestedArticleListPath(page.relativePath);
        if (nestedPath) {
          const target = join(dir.pathname, nestedPath);
          await mkdir(dirname(target), { recursive: true });
          await rename(page.absolutePath, target);
        }
      }
      if (
        !aiAgentFailuresReportEnabled(
          process.env[AI_AGENT_FAILURES_REPORT_ENABLED_ENV],
        )
      ) {
        await rm(join(dir.pathname, "report", "ai-agent-failures-2026"), {
          force: true,
          recursive: true,
        });
      }
      const articlesEnabled = articlePagesEnabled(
        process.env[ARTICLES_ENABLED_ENV],
      );
      if (!articlesEnabled) {
        for (const relativePath of [
          ...articleOutputPathsWhenDisabled(),
          "works.html",
          "news.html",
        ]) {
          await rm(join(dir.pathname, relativePath), {
            force: true,
            recursive: true,
          });
        }
        return;
      }
      for (const page of await generatedHtmlPaths(dir.pathname)) {
        const output = await readFile(page.absolutePath, "utf8");
        let described;
        try {
          described = page.relativePath.startsWith("private/")
            ? output
            : fillEmptyDescriptions(output, () =>
                pageDescriptionFor(servedPathFor(page.relativePath)),
              );
        } catch (error) {
          throw new Error(`${page.relativePath}: ${error.message}`, {
            cause: error,
          });
        }
        await writeFile(
          page.absolutePath,
          canonicalHrefFor(
            described,
            `https://uminoseisaku.com${servedPathFor(page.relativePath)}`,
          ),
        );
      }
      const robotsPath = join(dir.pathname, "robots.txt");
      const robots = await readFile(robotsPath, "utf8");
      await writeFile(
        robotsPath,
        `${robots}Sitemap: https://uminoseisaku.com/sitemap.xml\n`,
      );
      await writeSitemapFromBuild(dir.pathname, "https://uminoseisaku.com");
    },
  },
};

export default defineConfig({
  base: "/",
  cacheDir: buildCacheDirectory,
  outDir: "../_site",
  publicDir: "../docs",
  build: {
    format: "file",
    assets: "astro-assets",
  },
  integrations: [react(), preserveIndexRoutes],
  vite: {
    build: { emptyOutDir: false },
  },
});
