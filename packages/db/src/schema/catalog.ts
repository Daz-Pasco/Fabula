import {
  boolean,
  customType,
  index,
  integer,
  pgTable,
  text,
} from "drizzle-orm/pg-core";

const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" });

export const work = pgTable(
  "work",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    authors: text("authors").array().notNull(),
    genres: text("genres").array().notNull(),
    year: integer("year").notNull(),
    search: tsvector("search").notNull(),
  },
  (table) => [index("work_search_idx").using("gin", table.search)],
);

export const edition = pgTable(
  "edition",
  {
    id: text("id").primaryKey(),
    workId: text("work_id")
      .notNull()
      .references(() => work.id),
    title: text("title").notNull(),
    language: text("language").notNull(),
    isbn: text("isbn"),
    pages: integer("pages").notNull(),
    sourceUrl: text("source_url").notNull(),
    publisher: text("publisher").notNull(),
    licenseUrl: text("license_url").notNull(),
    rightsNote: text("rights_note").notNull(),
    epubSha256: text("epub_sha256").notNull(),
    coverSha256: text("cover_sha256").notNull(),
    published: boolean("published").notNull(),
  },
  (table) => [index("edition_work_idx").on(table.workId)],
);
