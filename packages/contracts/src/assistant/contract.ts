import { asyncIteratorObject, oc } from "@orpc/contract";
import { z } from "zod";
import { catalogFilter, workSummarySchema } from "../catalog/contract";
import { libraryEntrySchema } from "../library/contract";
import { preferencesSchema } from "../preferences/contract";
import { recommendationsSchema } from "../recommendations/contract";
import { operationId } from "../shared/writes";
import {
  assistantSettingsSchema,
  assistantSettingsUpdateSchema,
} from "./settings";

export const maxMessageLength = 4_000;

export const assistantTools = [
  "searchBooks",
  "getBookDetails",
  "getMyLibrary",
  "getMyPreferences",
  "getRecommendations",
  "proposeLibraryChange",
  "proposePreferencesChange",
] as const;

export type AssistantTool = (typeof assistantTools)[number];

export const runStates = [
  "active",
  "completed",
  "interrupted",
  "failed",
] as const;

export const runFailures = [
  "stopped",
  "expired",
  "timeout",
  "quota",
  "unavailable",
  "output_limit",
  "context_limit",
  "tool_limit",
  "step_limit",
] as const;

export type RunFailureCode = (typeof runFailures)[number];

export const proposalStates = [
  "proposed",
  "executed",
  "already_present",
  "rejected",
  "expired",
  "failed",
] as const;

const { state, rating } = libraryEntrySchema.shape;
const authors = workSummarySchema.shape.authors.default([]);

const proposalSummary = z.discriminatedUnion("kind", [
  z.object({
    kind: z.enum(["add", "update", "remove"]),
    title: z.string(),
    authors,
    state: state.optional(),
    rating: rating.optional(),
  }),
  z.object({
    kind: z.literal("preferences"),
    genres: preferencesSchema.shape.genres.optional(),
    favorites: z
      .array(
        workSummarySchema.pick({ id: true, title: true }).extend({ authors }),
      )
      .optional(),
  }),
]);

export type ProposalSummary = z.infer<typeof proposalSummary>;

const proposalSchema = z.object({
  id: z.uuid(),
  state: z.enum(proposalStates),
  summary: proposalSummary,
  expiresAt: z.iso.datetime(),
});

export type Proposal = z.infer<typeof proposalSchema>;

const runRecommendation = z.object({
  filter: catalogFilter,
  selection: recommendationsSchema,
});

export type RunRecommendation = z.infer<typeof runRecommendation>;

const runSchema = z.object({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  state: z.enum(runStates),
  failure: z.enum(runFailures).nullable(),
  input: z.string(),
  output: z.string(),
  tools: z.array(z.enum(assistantTools)),
  recommendations: z.array(runRecommendation),
  proposals: z.array(proposalSchema),
});

export type AssistantRun = z.infer<typeof runSchema>;

const assistantEvent = z.discriminatedUnion("type", [
  z.object({ type: z.literal("tool"), name: z.enum(assistantTools) }),
  z.object({
    type: z.literal("recommendation"),
    recommendation: runRecommendation,
  }),
  z.object({ type: z.literal("text"), text: z.string() }),
  z.object({ type: z.literal("end"), run: runSchema }),
]);

export type AssistantEvent = z.infer<typeof assistantEvent>;

const chatPage = z.object({
  runs: z.array(runSchema),
  earlier: z.uuid().nullable(),
});

export type ChatPage = z.infer<typeof chatPage>;

const message = z.object({
  runId: operationId,
  text: z.string().trim().min(1).max(maxMessageLength),
  openWorkId: z.string().min(1).nullable().default(null),
});

export type AssistantMessage = z.infer<typeof message>;

const clearing = z.object({
  through: z.array(operationId).max(2),
  inFlight: operationId.optional(),
});

export type ChatClearing = z.infer<typeof clearing>;

const decision = z.object({
  proposalId: z.uuid(),
  decision: z.enum(["approve", "reject"]),
});

export type ProposalDecision = z.infer<typeof decision>;

export const assistantContract = {
  status: oc.output(z.object({ available: z.boolean() })),
  settings: oc.output(assistantSettingsSchema),
  saveSettings: oc
    .errors({ CONFLICT: {} })
    .input(assistantSettingsUpdateSchema.extend({ operationId }))
    .output(assistantSettingsSchema),
  messages: oc
    .input(z.object({ before: z.uuid().nullable().default(null) }))
    .output(chatPage),
  clear: oc
    .errors({ CONFLICT: {} })
    .input(
      clearing
        .extend({ operationId })
        .refine(({ through, inFlight }) => through.length > 0 || inFlight, {
          error: "Name at least one message.",
        }),
    )
    .output(z.null()),
  run: oc
    .errors({ NOT_FOUND: {} })
    .input(z.object({ runId: operationId }))
    .output(runSchema),
  send: oc
    .errors({
      NOT_FOUND: {},
      CONFLICT: {},
      TOO_MANY_REQUESTS: {},
      SERVICE_UNAVAILABLE: {},
    })
    .input(message)
    .output(asyncIteratorObject(assistantEvent)),
  stop: oc
    .errors({ NOT_FOUND: {} })
    .input(z.object({ runId: operationId }))
    .output(z.null()),
  decide: oc
    .errors({ NOT_FOUND: {}, CONFLICT: {} })
    .input(decision)
    .output(proposalSchema),
};
