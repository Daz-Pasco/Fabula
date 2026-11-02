import { oc } from "@orpc/contract";
import { z } from "zod";
import { pageInput, paginated } from "../shared/pagination";

export const coverWidths = [160, 320, 480] as const;

export const coverWidth = z.literal(coverWidths);

export type CoverWidth = z.infer<typeof coverWidth>;

export const workSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  authors: z.array(z.string()),
  genres: z.array(z.string()),
  year: z.number().int(),
  pages: z.number().int().positive(),
  coverUrl: z.string(),
});

export type WorkSummary = z.infer<typeof workSummarySchema>;

const editionSchema = z.object({
  id: z.string(),
  title: z.string(),
  language: z.string(),
  year: z.number().int().nullable(),
  isbn: z.string().nullable(),
  pages: z.number().int().positive(),
  coverUrl: z.string(),
  sourceUrl: z.url(),
  publisher: z.string(),
  licenseUrl: z.url(),
  rightsNote: z.string(),
  epub: z
    .object({ url: z.string(), bytes: z.number().int().positive() })
    .nullable(),
});

export type Edition = z.infer<typeof editionSchema>;

export const catalogFilter = z.object({
  query: z.string().max(240).default(""),
  genre: z.string().max(80).default(""),
  maxPages: z.number().int().positive().max(10_000).nullable().default(null),
});

export type CatalogFilter = z.output<typeof catalogFilter>;

export const discoveryInput = pageInput.extend({
  ...catalogFilter.shape,
  sort: z.enum(["relevance", "title", "year"]).default("relevance"),
});

export type DiscoveryInput = z.output<typeof discoveryInput>;

const genresInput = pageInput.extend({
  genres: z.array(z.string().min(1).max(80)).min(1).max(64),
});

export type GenresInput = z.output<typeof genresInput>;

export const catalogContract = {
  genres: oc.output(
    z.array(
      z.object({ genre: z.string(), count: z.number().int().positive() }),
    ),
  ),
  discover: oc.input(discoveryInput).output(paginated(workSummarySchema)),
  byGenres: oc.input(genresInput).output(paginated(workSummarySchema)),
  detail: oc
    .errors({ NOT_FOUND: {} })
    .input(z.object({ id: z.string().min(1) }))
    .output(
      z.object({ work: workSummarySchema, editions: z.array(editionSchema) }),
    ),
};
