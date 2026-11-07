import type { CatalogFilter, DiscoveryInput } from "@fabula/contracts/catalog";
import type { Transaction } from "@fabula/db/connection";
import { edition, work } from "@fabula/db/schema";
import {
  and,
  asc,
  countDistinct,
  desc,
  eq,
  getColumns,
  inArray,
  lte,
  type SQL,
  sql,
} from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { summaryColumns, toSummary } from "./summary";

export function selectGenres(transaction: Transaction) {
  const genre = sql<string>`unnest(${work.genres})`.as("genre");

  return transaction
    .select({ genre, count: countDistinct(work.id) })
    .from(work)
    .innerJoin(
      edition,
      and(eq(edition.workId, work.id), eq(edition.published, true)),
    )
    .groupBy(genre)
    .orderBy(genre);
}

const hasGenre = (
  genres: AnyPgColumn<{ data: string[] }>,
  genre: string | SQL<string>,
) => sql`lower(trim(${genre})) in (select lower(unnest(${genres})))`;

export function matchingWorks(
  transaction: Transaction,
  { query, genre, maxPages }: CatalogFilter,
) {
  const terms = query.trim();
  const words = sql`plainto_tsquery('simple', ${terms})`;

  return transaction
    .selectDistinctOn([work.id], {
      ...summaryColumns,
      relevance: sql<number>`ts_rank_cd(${work.search}, ${words})`.as(
        "relevance",
      ),
    })
    .from(work)
    .innerJoin(edition, eq(edition.workId, work.id))
    .where(
      and(
        eq(edition.published, true),
        terms ? sql`${work.search} @@ ${words}` : undefined,
        genre.trim() ? hasGenre(work.genres, genre) : undefined,
        maxPages ? lte(edition.pages, maxPages) : undefined,
      ),
    )
    .orderBy(work.id, edition.id)
    .as("matching_works");
}

type MatchingWorks = ReturnType<typeof matchingWorks>;

const orders = {
  relevance: (works) => [desc(works.relevance)],
  title: () => [],
  year: (works) => [desc(works.year)],
} satisfies Record<DiscoveryInput["sort"], (works: MatchingWorks) => SQL[]>;

export function selectPage(
  transaction: Transaction,
  works: MatchingWorks,
  {
    sort,
    limit,
    offset,
  }: { sort: DiscoveryInput["sort"]; limit: number; offset: number },
) {
  return transaction
    .select()
    .from(works)
    .orderBy(...orders[sort](works), asc(works.title), asc(works.id))
    .limit(limit)
    .offset(offset);
}

export function selectEveryMatch(
  transaction: Transaction,
  works: MatchingWorks,
) {
  return transaction
    .select()
    .from(works)
    .orderBy(asc(works.title), asc(works.id));
}

export function worksOfGenres(transaction: Transaction, genres: string[]) {
  const works = matchingWorks(transaction, {
    query: "",
    genre: "",
    maxPages: null,
  });
  const place = sql<number>`chosen.place`;
  const turns = transaction
    .select({
      ...getColumns(works),
      place: place.as("place"),
      turn: sql<number>`row_number() over (partition by ${place} order by ${works.title}, ${works.id})`.as(
        "turn",
      ),
    })
    .from(works)
    .innerJoin(
      sql`unnest(${sql.param(genres)}::text[]) with ordinality as chosen(genre, place)`,
      hasGenre(works.genres, sql<string>`chosen.genre`),
    )
    .as("turns");

  return transaction
    .selectDistinctOn([turns.id])
    .from(turns)
    .orderBy(turns.id, turns.turn, turns.place)
    .as("works_of_genres");
}

export function selectTurns(
  transaction: Transaction,
  works: ReturnType<typeof worksOfGenres>,
  { limit, offset }: { limit: number; offset: number },
) {
  return transaction
    .select()
    .from(works)
    .orderBy(asc(works.turn), asc(works.place))
    .limit(limit)
    .offset(offset);
}

export type MatchingWork = Awaited<ReturnType<typeof selectEveryMatch>>[number];

export function workSummaries(transaction: Transaction) {
  return transaction
    .selectDistinctOn([work.id], summaryColumns)
    .from(work)
    .innerJoin(edition, eq(edition.workId, work.id))
    .orderBy(work.id, edition.id)
    .as("work_summary");
}

export function editionSummaries(transaction: Transaction) {
  return transaction
    .select(summaryColumns)
    .from(edition)
    .innerJoin(work, eq(work.id, edition.workId))
    .as("edition_summary");
}

export async function selectWorks(transaction: Transaction, ids: string[]) {
  const works = workSummaries(transaction);
  const rows = await transaction
    .select()
    .from(works)
    .where(inArray(works.id, ids));

  return rows.map(toSummary);
}

export async function worksExist(transaction: Transaction, ids: string[]) {
  return (await transaction.$count(work, inArray(work.id, ids))) === ids.length;
}

export function selectWorkEditions(transaction: Transaction, workId: string) {
  return transaction
    .select({ summary: summaryColumns, edition })
    .from(work)
    .innerJoin(edition, eq(edition.workId, work.id))
    .where(eq(work.id, workId))
    .orderBy(edition.id);
}

export async function selectWorkHeading(transaction: Transaction, id: string) {
  const [row] = await transaction
    .select({ id: work.id, title: work.title, authors: work.authors })
    .from(work)
    .innerJoin(edition, eq(edition.workId, work.id))
    .where(eq(work.id, id))
    .limit(1);

  return row ?? null;
}

export async function selectEditionHeading(
  transaction: Transaction,
  id: string,
) {
  const [row] = await transaction
    .select({
      workId: edition.workId,
      title: edition.title,
      authors: work.authors,
    })
    .from(edition)
    .innerJoin(work, eq(work.id, edition.workId))
    .where(eq(edition.id, id));

  return row;
}

export async function editionExists(transaction: Transaction, id: string) {
  return (await transaction.$count(edition, eq(edition.id, id))) > 0;
}
