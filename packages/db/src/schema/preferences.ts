import { integer, pgTable, primaryKey, text } from "drizzle-orm/pg-core";
import { work } from "./catalog";
import { user } from "./identity";

export const preferences = pgTable("preferences", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  genres: text("genres").array().default([]).notNull(),
  revision: integer("revision").default(1).notNull(),
});

export const favoriteWork = pgTable(
  "favorite_work",
  {
    userId: text("user_id")
      .notNull()
      .references(() => preferences.userId, { onDelete: "cascade" }),
    workId: text("work_id")
      .notNull()
      .references(() => work.id),
    position: integer("position").notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.workId] })],
);
