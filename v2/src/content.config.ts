import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
import { join } from "node:path";
import { articleSchema } from "./article-schema";

const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
  schema: z.object({
    date: z.string(),
    title: z.string(),
  }),
});

const works = defineCollection({
  loader: glob({
    pattern: "**/*.md",
    base: join(
      process.env.UMINO_ARTICLE_CONTENT_ROOT ?? "./src/content",
      "works",
    ),
  }),
  schema: articleSchema,
});

const news = defineCollection({
  loader: glob({
    pattern: "**/*.md",
    base: join(
      process.env.UMINO_ARTICLE_CONTENT_ROOT ?? "./src/content",
      "news",
    ),
  }),
  schema: articleSchema,
});

export const collections = { blog, works, news };
