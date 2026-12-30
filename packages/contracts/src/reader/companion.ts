import { z } from "zod";
import { questionLength } from "./limits";
import { textPointSchema, textRangeSchema } from "./text";

export const questionSchema = z.object({
  question: z.string().trim().min(1).max(questionLength),
  readTo: textPointSchema,
  selection: textRangeSchema.optional(),
});

export type Question = z.infer<typeof questionSchema>;

const evidenceSchema = z.object({ range: textRangeSchema, quote: z.string() });
const claimSchema = evidenceSchema.extend({ text: z.string() });

export type Claim = z.infer<typeof claimSchema>;

export const answerSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("answered"),
    claims: z.array(claimSchema).min(1),
  }),
  z.object({
    status: z.literal("passages"),
    passages: z.array(evidenceSchema).min(1),
  }),
  z.object({ status: z.literal("insufficient") }),
]);

export type Answer = z.infer<typeof answerSchema>;
