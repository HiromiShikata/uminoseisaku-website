import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import {
  copyFile,
  cp,
  mkdir,
  readFile,
  rm,
  rename,
  writeFile,
} from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { enforcePrivatePageBuildPolicy } from "./private-pages-build-policy.mjs";
import { expo2027BookingEnabled } from "./expo2027-booking-flag.mjs";
import { isExpo2027OsakaPocEnabled } from "./feature-flags.mjs";

const expo2027osakaPublicDirectory = fileURLToPath(
  new URL("./public/expo2027osaka", import.meta.url),
);

const servePublicExpo2027osakaDirectory = {
  name: "serve-public-expo2027osaka-directory",
  hooks: {
    "astro:server:setup": ({ server }) => {
      server.middlewares.use(async (request, response, next) => {
        const pathname = new URL(request.url ?? "/", "http://localhost")
          .pathname;
        if (
          !pathname.startsWith("/expo2027osaka/") ||
          !pathname.endsWith(".css")
        ) {
          return next();
        }
        const file = fileURLToPath(
          new URL(`./public${pathname}`, import.meta.url),
        );
        try {
          const content = await readFile(file);
          response.setHeader("Content-Type", "text/css; charset=utf-8");
          response.end(content);
        } catch (error) {
          if (error.code === "ENOENT") {
            return next();
          }
          next(error);
        }
      });
    },
    "astro:build:done": async ({ dir }) => {
      await cp(
        expo2027osakaPublicDirectory,
        join(dir.pathname, "expo2027osaka"),
        {
          recursive: true,
        },
      );
      if (!isExpo2027OsakaPocEnabled(process.env)) {
        await rm(join(dir.pathname, "expo2027osaka", "poc"), {
          force: true,
          recursive: true,
        });
        await rm(join(dir.pathname, "expo2027osaka", "poc.css"), {
          force: true,
        });
      }
    },
  },
};

const outputArgumentIndex = process.argv.indexOf("--outDir");
const requestedOutputDirectory =
  outputArgumentIndex >= 0 ? process.argv[outputArgumentIndex + 1] : undefined;
const buildCacheDirectory = requestedOutputDirectory
  ? resolve(dirname(requestedOutputDirectory), ".uminoseisaku-astro-cache")
  : "./.astro";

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
        "expo2027osaka/poc",
        "guide/ai",
        "lp-preview/generative-ai",
        "lp-preview/system-development",
        "lp-preview/system-renewal",
        "lp-preview/thanks/consultation",
        "lp-preview/thanks/download",
        "ma",
        "private/ma",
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
  integrations: [
    react(),
    preserveIndexRoutes,
    servePublicExpo2027osakaDirectory,
  ],
  vite: {
    build: { emptyOutDir: false },
  },
});
