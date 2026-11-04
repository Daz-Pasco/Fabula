import {
  assistantTools,
  type ProposalSummary,
  proposalStates,
  type RunRecommendation,
  runFailures,
  runStates,
} from "@fabula/contracts/assistant";
import {
  answerLengths,
  assistantColors,
  assistantFaces,
  assistantTones,
} from "@fabula/contracts/assistant/settings";
import type { LibraryRemoval, LibraryUpdate } from "@fabula/contracts/library";
import type { PreferencesUpdate } from "@fabula/contracts/preferences";
import { defineRelationsPart, eq } from "drizzle-orm";
import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { instant } from "./columns";
import { user } from "./identity";

const reader = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

export const runState = pgEnum("assistant_run_state", runStates);
export const runFailure = pgEnum("assistant_run_failure", runFailures);

export const assistantRun = pgTable(
  "assistant_run",
  {
    id: uuid("id").primaryKey(),
    userId: reader(),
    state: runState("state").default("active").notNull(),
    failure: runFailure("failure"),
    input: text("input").notNull(),
    output: text("output").default("").notNull(),
    recommendations: jsonb("recommendations")
      .$type<RunRecommendation[]>()
      .default([])
      .notNull(),
    steps: integer("steps").default(0).notNull(),
    toolCalls: integer("tool_calls").default(0).notNull(),
    createdAt: instant("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("assistant_run_user_idx").on(table.userId, table.createdAt, table.id),
    uniqueIndex("assistant_run_active")
      .on(table.userId)
      .where(eq(table.state, "active")),
  ],
);

export const assistantMessage = pgTable(
  "assistant_message",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    userId: reader(),
    sentAt: instant("sent_at").defaultNow().notNull(),
  },
  (table) => [
    index("assistant_message_user_idx").on(table.userId, table.sentAt),
  ],
);

export const assistantNotes = pgTable(
  "assistant_notes",
  {
    userId: reader().primaryKey(),
    text: text("text").notNull(),
    runId: uuid("run_id")
      .notNull()
      .references(() => assistantRun.id, { onDelete: "cascade" }),
  },
  (table) => [index("assistant_notes_run_idx").on(table.runId)],
);

export const assistantColor = pgEnum("assistant_color", assistantColors);
export const assistantFace = pgEnum("assistant_face", assistantFaces);
export const assistantTone = pgEnum("assistant_tone", assistantTones);
export const answerLength = pgEnum("assistant_answer_length", answerLengths);

export const assistantSettings = pgTable("assistant_settings", {
  userId: reader().primaryKey(),
  name: text("name").notNull(),
  color: assistantColor("color").notNull(),
  face: assistantFace("face").notNull(),
  tone: assistantTone("tone").notNull(),
  length: answerLength("length").notNull(),
  avoidSpoilers: boolean("avoid_spoilers").notNull(),
  readerName: text("reader_name").notNull(),
  wishes: text("wishes").notNull(),
});

export const toolName = pgEnum("assistant_tool", assistantTools);

export const assistantToolCall = pgTable(
  "assistant_tool_call",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    runId: uuid("run_id")
      .notNull()
      .references(() => assistantRun.id, { onDelete: "cascade" }),
    name: toolName("name").notNull(),
    input: jsonb("input"),
    result: jsonb("result"),
    createdAt: instant("created_at").defaultNow().notNull(),
  },
  (table) => [index("assistant_tool_call_run_idx").on(table.runId)],
);

export type AssistantChange =
  | { kind: "add"; workId: string }
  | ({ kind: "update" } & LibraryUpdate)
  | ({ kind: "remove" } & LibraryRemoval)
  | ({ kind: "preferences" } & PreferencesUpdate);

export const actionState = pgEnum("assistant_action_state", proposalStates);

export const assistantAction = pgTable(
  "assistant_action",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    runId: uuid("run_id")
      .notNull()
      .references(() => assistantRun.id, { onDelete: "cascade" }),
    state: actionState("state").default("proposed").notNull(),
    change: jsonb("change").$type<AssistantChange>().notNull(),
    summary: jsonb("summary").$type<ProposalSummary>().notNull(),
    createdAt: instant("created_at").defaultNow().notNull(),
    expiresAt: instant("expires_at").notNull(),
  },
  (table) => [index("assistant_action_run_idx").on(table.runId)],
);

export const assistantRelations = defineRelationsPart(
  { assistantRun, assistantToolCall, assistantAction },
  (r) => ({
    assistantRun: {
      calls: r.many.assistantToolCall({
        from: r.assistantRun.id,
        to: r.assistantToolCall.runId,
      }),
      actions: r.many.assistantAction({
        from: r.assistantRun.id,
        to: r.assistantAction.runId,
      }),
    },
  }),
);
