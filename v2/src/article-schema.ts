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
    lang: z.enum(["ja", "en"]).optional(),
    translationOf: z.string().trim().min(1).optional(),
  })
  .strict();

export function articleLanguage(data: { lang?: "ja" | "en" }): "ja" | "en" {
  return data.lang ?? "ja";
}

const englishMonths = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export function formatArticleDate(
  publishDate: string,
  lang: "ja" | "en" = "ja",
): string {
  const [year, month, day] = publishDate.split("-");
  if (lang === "en") {
    return `${englishMonths[Number(month) - 1]} ${Number(day)}, ${year}`;
  }
  return `${Number(year)}年${Number(month)}月${Number(day)}日`;
}
