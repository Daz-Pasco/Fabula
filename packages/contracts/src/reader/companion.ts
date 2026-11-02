import { z } from "zod";
import { questionLength, styleLength } from "./limits";
import { textPointSchema, textRangeSchema } from "./text";

export const readingModes = [
  "study",
  "spoiler-free",
  "passage",
  "custom",
] as const;

export type ReadingModeName = (typeof readingModes)[number];

export const questionSchema = z.object({
  mode: z.enum(readingModes),
  action: z.enum(["find", "ask"]),
  question: z.string().trim().min(1).max(questionLength),
  style: z.string().trim().max(styleLength).optional(),
  readTo: textPointSchema,
  selection: textRangeSchema.optional(),
  protect: z.boolean(),
});

export type Question = z.infer<typeof questionSchema>;

const evidenceSchema = z.object({ range: textRangeSchema, quote: z.string() });

export type Evidence = z.infer<typeof evidenceSchema>;

const claimSchema = z.discriminatedUnion("support", [
  evidenceSchema.extend({ support: z.literal("verified"), text: z.string() }),
  evidenceSchema.extend({
    support: z.literal("unchecked"),
    text: z.string().nullable(),
  }),
  evidenceSchema.extend({ support: z.literal("unproven"), text: z.null() }),
]);

export type Claim = z.infer<typeof claimSchema>;

export const answerSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("answered"),
    claims: z.array(claimSchema).min(1),
  }),
  z.object({
    status: z.literal("passages"),
    providerAvailable: z.boolean(),
    passages: z.array(evidenceSchema).min(1),
  }),
  z.object({ status: z.literal("insufficient") }),
]);

export type Answer = z.infer<typeof answerSchema>;
