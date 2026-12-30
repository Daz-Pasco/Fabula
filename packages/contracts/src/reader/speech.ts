import { z } from "zod";
import { textRangeSchema } from "./text";

export const voices = ["af_heart", "bf_emma"] as const;

export type Voice = (typeof voices)[number];

export const spokenPassageSchema = z.object({
  range: textRangeSchema,
  audio: z.file(),
});

export type SpokenPassage = z.infer<typeof spokenPassageSchema>;
