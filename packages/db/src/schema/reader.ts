import {
  documentFormats,
  documentStates,
} from "@fabula/contracts/reader/documents";
import type { Outline } from "@fabula/contracts/reader/outline";
import {
  readerFlows,
  readerFonts,
  readerThemes,
} from "@fabula/contracts/reader/settings";
import { between, lt, sql } from "drizzle-orm";
import {
  bigint,
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { edition } from "./catalog";
import { instant } from "./columns";
import { user } from "./identity";

const reader = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

export const documentFormat = pgEnum(
  "personal_document_format",
  documentFormats,
);
export const documentState = pgEnum("personal_document_state", documentStates);

export const personalDocument = pgTable(
  "personal_document",
  {
    id: text("id").primaryKey(),
    userId: reader(),
    title: text("title").notNull(),
    author: text("author"),
    cover: text("cover"),
    format: documentFormat("format").notNull(),
    state: documentState("state").default("queued").notNull(),
    attemptId: uuid("attempt_id"),
    failure: text("failure"),
    createdAt: instant("created_at").defaultNow().notNull(),
    updatedAt: instant("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("personal_document_user_idx").on(table.userId, table.createdAt),
  ],
);

export const readerText = pgTable(
  "reader_text",
  {
    id: text("id").primaryKey(),
    editionId: text("edition_id")
      .unique()
      .references(() => edition.id),
    documentId: text("document_id")
      .unique()
      .references(() => personalDocument.id, { onDelete: "cascade" }),
    digest: text("digest").notNull(),
    textDigest: text("text_digest").notNull(),
    outline: jsonb("outline").$type<Outline>().notNull(),
  },
  (table) => [
    check(
      "reader_text_source",
      sql`num_nonnulls(${table.editionId}, ${table.documentId}) = 1`,
    ),
  ],
);

const textId = () =>
  text("text_id")
    .notNull()
    .references(() => readerText.id, { onDelete: "cascade" });

export const readingPosition = pgTable(
  "reading_position",
  {
    userId: reader(),
    textId: textId(),
    section: integer("section").notNull(),
    offset: integer("offset").notNull(),
    progress: doublePrecision("progress").notNull(),
    revision: integer("revision").default(1).notNull(),
    savedAt: instant("saved_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.textId] }),
    index("reading_position_recent_idx").on(table.userId, table.savedAt),
    index("reading_position_text_idx").on(table.textId),
    check("reading_position_progress", between(table.progress, 0, 1)),
  ],
);

export const bookmark = pgTable(
  "bookmark",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: reader(),
    textId: textId(),
    section: integer("section").notNull(),
    start: integer("start").notNull(),
    end: integer("end").notNull(),
    quote: text("quote").notNull(),
    note: text("note"),
    revision: integer("revision").default(1).notNull(),
    createdAt: instant("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("bookmark_user_text_idx").on(table.userId, table.textId),
    index("bookmark_text_idx").on(table.textId),
    check("bookmark_range", lt(table.start, table.end)),
  ],
);

export const readerTheme = pgEnum("reader_theme", readerThemes);
export const readerFont = pgEnum("reader_font", readerFonts);
export const readerFlow = pgEnum("reader_flow", readerFlows);

export const readerSettings = pgTable("reader_settings", {
  userId: reader().primaryKey(),
  theme: readerTheme("theme").notNull(),
  font: readerFont("font").notNull(),
  fontSize: integer("font_size").notNull(),
  lineHeight: doublePrecision("line_height").notNull(),
  flow: readerFlow("flow").notNull(),
});

export const readerQuestion = pgTable(
  "reader_question",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    userId: reader(),
    askedAt: instant("asked_at").defaultNow().notNull(),
  },
  (table) => [
    index("reader_question_user_idx").on(table.userId, table.askedAt),
  ],
);
