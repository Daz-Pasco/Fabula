import { z } from "zod";
import {
  comparePoints,
  type TextPoint,
  type TextRange,
  textPointSchema,
} from "./text";

const contentsEntrySchema = z.object({
  title: z.string().min(1),
  at: textPointSchema,
  get entries() {
    return z.array(contentsEntrySchema).optional();
  },
});

export type ContentsEntry = z.infer<typeof contentsEntrySchema>;

export const imageNameSchema = z.string().regex(/^\d+\.(png|jpg)$/);

export const outlineSchema = z.object({
  language: z.string().min(1),
  start: textPointSchema,
  sections: z.array(z.object({ length: z.int().nonnegative() })).min(1),
  images: z.array(imageNameSchema).optional(),
  contents: z.array(contentsEntrySchema),
});

export type Outline = z.infer<typeof outlineSchema>;

function charactersBefore({ sections }: Outline, at: TextPoint) {
  return sections
    .slice(0, at.section)
    .reduce((total, { length }) => total + length, at.offset);
}

function totalCharacters({ sections }: Outline) {
  return sections.reduce((total, { length }) => total + length, 0);
}

export function progressOf(outline: Outline, at: TextPoint) {
  return charactersBefore(outline, at) / totalCharacters(outline);
}

export const charactersLeft = (outline: Outline, at: TextPoint) =>
  totalCharacters(outline) - charactersBefore(outline, at);

export function hasPoint({ sections }: Outline, at: TextPoint) {
  const section = sections[at.section];

  return section !== undefined && at.offset <= section.length;
}

export function hasRange(outline: Outline, { section, end }: TextRange) {
  return hasPoint(outline, { section, offset: end });
}

function innermostEntry(
  entries: readonly ContentsEntry[],
  place: TextPoint,
): ContentsEntry | undefined {
  const entry = entries.findLast(({ at }) => comparePoints(at, place) <= 0);

  return entry && (innermostEntry(entry.entries ?? [], place) ?? entry);
}

export function entryAt({ contents }: Outline, { section, offset }: TextPoint) {
  return innermostEntry(contents, { section, offset: offset + 1 });
}
