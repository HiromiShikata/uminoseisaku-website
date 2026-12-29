import { z } from "zod";
import { publicationStartInstant } from "./publication";

const publishDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    try {
      publicationStartInstant(value);
      return true;
    } catch {
      return false;
    }
  });

export const articleSchema = z
  .object({
    title: z.string().trim().min(1),
    summary: z.string().trim().min(1),
    publishDate,
  })
  .strict();
