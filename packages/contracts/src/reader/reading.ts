import { z } from "zod";
import { workSummarySchema } from "../catalog/contract";
import { revision } from "../shared/writes";
import { textPointSchema, textRangeSchema } from "./text";

const progress = z.number().min(0).max(1);

export const positionSchema = z.object({
  at: textPointSchema,
  progress,
  revision,
  savedAt: z.iso.datetime(),
});

export type Position = z.infer<typeof positionSchema>;

export const bookmarkSchema = z.object({
  id: z.uuid(),
  range: textRangeSchema,
  quote: z.string(),
  note: z.string().nullable(),
  revision,
  createdAt: z.iso.datetime(),
});

export type Bookmark = z.infer<typeof bookmarkSchema>;

export const recentBookSchema = z.object({
  textId: z.string(),
  work: workSummarySchema,
  progress,
  sectionTitle: z.string().nullable(),
  savedAt: z.iso.datetime(),
});

export type RecentBook = z.infer<typeof recentBookSchema>;
