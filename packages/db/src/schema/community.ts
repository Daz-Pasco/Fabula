import { reviewStates } from "@fabula/contracts/community";
import { between, ne, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { work } from "./catalog";
import { instant } from "./columns";
import { user } from "./identity";

const reader = (name: string) =>
  text(name)
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

export const friendship = pgTable(
  "friendship",
  {
    requesterId: reader("requester_id"),
    addresseeId: reader("addressee_id"),
    isAccepted: boolean("is_accepted").default(false).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.requesterId, table.addresseeId] }),
    uniqueIndex("friendship_pair").on(
      sql`least(${table.requesterId}, ${table.addresseeId})`,
      sql`greatest(${table.requesterId}, ${table.addresseeId})`,
    ),
    index("friendship_addressee_idx").on(table.addresseeId),
    check("friendship_not_self", ne(table.requesterId, table.addresseeId)),
  ],
);

export const reviewState = pgEnum("review_state", reviewStates);

export const review = pgTable(
  "review",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: reader("user_id"),
    workId: text("work_id")
      .notNull()
      .references(() => work.id),
    rating: integer("rating").notNull(),
    state: reviewState("state").notNull(),
    body: text("body").notNull(),
    hasSpoilers: boolean("has_spoilers").notNull(),
    revision: integer("revision").default(1).notNull(),
    createdAt: instant("created_at").defaultNow().notNull(),
  },
  (table) => [
    unique("review_user_work").on(table.userId, table.workId),
    index("review_work_idx").on(table.workId),
    check("review_rating", between(table.rating, 1, 5)),
  ],
);

export const reviewVote = pgTable(
  "review_vote",
  {
    reviewId: uuid("review_id")
      .notNull()
      .references(() => review.id, { onDelete: "cascade" }),
    userId: reader("user_id"),
  },
  (table) => [
    primaryKey({ columns: [table.reviewId, table.userId] }),
    index("review_vote_user_idx").on(table.userId),
  ],
);

export const reviewReport = pgTable(
  "review_report",
  {
    authorId: reader("author_id"),
    workId: text("work_id")
      .notNull()
      .references(() => work.id),
    userId: reader("user_id"),
  },
  (table) => [
    primaryKey({ columns: [table.authorId, table.workId, table.userId] }),
    index("review_report_user_idx").on(table.userId),
  ],
);
