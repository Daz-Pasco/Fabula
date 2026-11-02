import { z } from "zod";

const section = z.int().nonnegative();

export const textPointSchema = z.object({
  section,
  offset: z.int().nonnegative(),
});

export type TextPoint = z.infer<typeof textPointSchema>;

export const textRangeSchema = z
  .object({ section, start: z.int().nonnegative(), end: z.int().positive() })
  .refine(({ start, end }) => start < end);

export type TextRange = z.infer<typeof textRangeSchema>;

export const editorialParts: ReadonlySet<string> = new Set([
  "titlepage",
  "halftitlepage",
  "imprint",
  "colophon",
  "copyright-page",
]);

export function comparePoints(a: TextPoint, b: TextPoint) {
  return a.section - b.section || a.offset - b.offset;
}
