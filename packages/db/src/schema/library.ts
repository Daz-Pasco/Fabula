import { readingStates } from "@fabula/contracts/library";
import { between } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { work } from "./catalog";
import { instant } from "./columns";
import { user } from "./identity";

export const readingState = pgEnum("reading_state", readingStates);

export const libraryEntry = pgTable(
  "library_entry",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    workId: text("work_id")
      .notNull()
      .references(() => work.id),
    state: readingState("state").notNull(),
    rating: integer("rating"),
    revision: integer("revision").default(1).notNull(),
    updatedAt: instant("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("library_entry_user_work").on(table.userId, table.workId),
    check("library_entry_rating", between(table.rating, 1, 5)),
  ],
);

export const interactionKind = pgEnum("interaction_kind", [
  ...readingStates,
  "rating",
  "removed",
]);

export const interactionOrigin = pgEnum("interaction_origin", [
  "reader",
  "assistant",
]);

export const interaction = pgTable(
  "interaction",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    workId: text("work_id")
      .notNull()
      .references(() => work.id),
    kind: interactionKind("kind").notNull(),
    value: integer("value"),
    origin: interactionOrigin("origin").notNull(),
    createdAt: instant("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("interaction_user_work_idx").on(table.userId, table.workId),
    check("interaction_value", between(table.value, 1, 5)),
  ],
);
