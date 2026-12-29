import { z } from "zod";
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

export function formatArticleDate(publishDate: string): string {
  const [year, month, day] = publishDate.split("-");
  return `${Number(year)}年${Number(month)}月${Number(day)}日`;
}
