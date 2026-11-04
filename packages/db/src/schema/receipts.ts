import { jsonb, pgTable, primaryKey, text } from "drizzle-orm/pg-core";
import { instant } from "./columns";
import { user } from "./identity";

export const operationReceipt = pgTable(
  "operation_receipt",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    operationId: text("operation_id").notNull(),
    fingerprint: text("fingerprint").notNull(),
    result: jsonb("result"),
    createdAt: instant("created_at").defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.operationId] })],
);
