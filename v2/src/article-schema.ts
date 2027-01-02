import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { z } from "zod";
import { articleAuthorIds } from "./article-authors";
import { publicationStartInstant } from "./publication";

const publishDate = z.preprocess(
  (value: unknown) => {
    if (!(value instanceof Date)) return value;
    if (Number.isNaN(value.getTime())) return value;
    return `${value.getUTCFullYear().toString().padStart(4, "0")}-${(value.getUTCMonth() + 1).toString().padStart(2, "0")}-${value.getUTCDate().toString().padStart(2, "0")}`;
  },
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((value) => {
      try {
        publicationStartInstant(value);
        return true;
      } catch {
        return false;
      }
    }),
);

export const articleSchema = z
  .object({
    title: z.string().trim().min(1),
    summary: z.string().trim().min(1),
    publishDate,
  })
  .strict();

// Blog-only optional fields. Other kinds keep the strict articleSchema unchanged.
export function createBlogArticleSchema(options: {
  authorIds: readonly string[];
  imageExists: (imagePath: string) => boolean;
}) {
  return articleSchema
    .extend({
      author: z
        .string()
        .refine((value) => options.authorIds.includes(value), {
          message: "author is not registered in article-authors.ts",
        })
        .optional(),
      image: z
        .string()
        .regex(/^\/img\/\S+$/)
        .optional(),
      imageAlt: z.string().trim().min(1).optional(),
    })
    .superRefine((article, context) => {
      if (article.image === undefined) {
        if (article.imageAlt !== undefined) {
          context.addIssue({
            code: "custom",
            path: ["image"],
            message: "image is required when imageAlt is set",
          });
        }
        return;
      }
      if (article.imageAlt === undefined) {
        context.addIssue({
          code: "custom",
          path: ["imageAlt"],
          message: "imageAlt is required when image is set",
        });
      }
      if (!options.imageExists(article.image)) {
        context.addIssue({
          code: "custom",
          path: ["image"],
          message: "image file is not found under docs/",
        });
      }
    });
}

// Astro publicDir is ../docs relative to the v2 root, where the build runs.
const publicRoot = resolve(process.cwd(), "../docs");

export const blogArticleSchema = createBlogArticleSchema({
  authorIds: articleAuthorIds,
  imageExists: (imagePath) => existsSync(join(publicRoot, imagePath)),
});

export function formatArticleDate(publishDate: string): string {
  const [year, month, day] = publishDate.split("-");
  return `${Number(year)}年${Number(month)}月${Number(day)}日`;
}
