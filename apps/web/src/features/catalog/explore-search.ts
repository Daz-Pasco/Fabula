import { discoveryInput } from "@fabula/contracts/catalog";
import { z } from "zod";

const { query, genre, sort, page } = discoveryInput.shape;

export const pageLimits = [150, 300, 500] as const;

const filterSearchSchema = z.object({
  query: query.catch(""),
  genre: genre.catch(""),
  maxPages: z.literal(pageLimits).nullable().default(null).catch(null),
});

type FilterSearch = z.output<typeof filterSearchSchema>;

export const noFilters = filterSearchSchema.parse({});

export const hasFilters = ({ query, genre, maxPages }: FilterSearch) =>
  Boolean(query || genre || maxPages);

export const exploreSearchSchema = filterSearchSchema.extend({
  sort: sort.catch("relevance"),
  page: page.catch(1),
});

export type ExploreSearch = z.output<typeof exploreSearchSchema>;

export const defaultExploreSearch = exploreSearchSchema.parse({});

export function toDiscoveryInput({
  query,
  genre,
  maxPages,
  sort,
  page,
}: ExploreSearch) {
  return { query, genre, maxPages, sort, page };
}

export type ChangeSearch = (patch: Partial<ExploreSearch>) => void;
