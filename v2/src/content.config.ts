import { defineCollection } from "astro:content";
import { join } from "node:path";
import { articleSchema } from "./article-schema";
import { articleLoader } from "./article-loader";

const contentRoot = process.env.UMINO_ARTICLE_CONTENT_ROOT ?? "./src/content";

const blog = defineCollection({
  loader: articleLoader(join(contentRoot, "blog")),
  schema: articleSchema,
});

const works = defineCollection({
  loader: articleLoader(join(contentRoot, "works")),
  schema: articleSchema,
});

const news = defineCollection({
  loader: articleLoader(join(contentRoot, "news")),
  schema: articleSchema,
});

const press = defineCollection({
  loader: articleLoader(join(contentRoot, "press")),
  schema: articleSchema,
});

export const collections = { blog, works, news, press };
