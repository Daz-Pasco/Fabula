import { z } from "zod";

const stepSchema = z.enum(["genres", "books"]);

export type Step = z.infer<typeof stepSchema>;

export const onboardingSearchSchema = z.object({
  step: stepSchema.default("genres").catch("genres"),
  redirect: z.string().optional().catch(undefined),
});
