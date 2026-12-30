import type { Transaction } from "@fabula/db/connection";
import { edition, work } from "@fabula/db/schema";
import { getColumns, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { CatalogEntry } from "./manifest";
import { refuseChangedEditions } from "./refuse-changes";

const ROWS_PER_INSERT = 1_000;

function* chunks<Row>(rows: Row[]) {
  for (let start = 0; start < rows.length; start += ROWS_PER_INSERT) {
    yield rows.slice(start, start + ROWS_PER_INSERT);
  }
}

function searchVector({ title, authors, genres, subjects }: CatalogEntry) {
  return sql<string>`
    setweight(to_tsvector('simple', ${title}), 'A') ||
    setweight(to_tsvector('simple', ${authors.join(" ")}), 'B') ||
    setweight(to_tsvector('simple', ${genres.join(" ")}), 'C') ||
    setweight(to_tsvector('simple', ${subjects.join(" ")}), 'D')`;
}

function firstEditions(entries: CatalogEntry[]) {
  const first = new Map<string, CatalogEntry>();

  for (const entry of entries) {
    const current = first.get(entry.workId);

    if (!current || entry.id < current.id) first.set(entry.workId, entry);
  }

  return [...first.values()];
}

export async function publishCatalog(
  transaction: Transaction,
  entries: CatalogEntry[],
) {
  await refuseChangedEditions(transaction, entries);

  for (const rows of chunks(firstEditions(entries))) {
    await transaction
      .insert(work)
      .values(
        rows.map((entry) => ({
          id: entry.workId,
          title: entry.title,
          authors: entry.authors,
          genres: entry.genres,
          year: entry.year,
          search: searchVector(entry),
        })),
      )
      .onConflictDoUpdate({
        target: work.id,
        set: getColumns(alias(work, "excluded")),
      });
  }

  await transaction.update(edition).set({ published: false });

  for (const rows of chunks(entries)) {
    await transaction
      .insert(edition)
      .values(
        rows.map((entry) => ({
          id: entry.id,
          workId: entry.workId,
          title: entry.title,
          language: entry.language,
          isbn: entry.isbn,
          pages: entry.pages,
          sourceUrl: entry.sourceUrl,
          publisher: entry.publisher,
          licenseUrl: entry.licenseUrl,
          rightsNote: entry.rightsNote,
          epubSha256: entry.sha256,
          coverSha256: entry.coverSha256,
          published: true,
        })),
      )
      .onConflictDoUpdate({
        target: edition.id,
        set: getColumns(alias(edition, "excluded")),
      });
  }
}
