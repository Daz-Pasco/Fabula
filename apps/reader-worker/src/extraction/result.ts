import {
  bookCardSchema,
  documentFailureSchema,
} from "@fabula/contracts/reader/documents";
import { outlineSchema } from "@fabula/contracts/reader/outline";
import { z } from "zod";

const digestSchema = z.string().regex(/^[0-9a-f]{64}$/);

const preparedFilesSchema = z.object({
  digest: digestSchema,
  textDigest: digestSchema,
  outline: outlineSchema,
});

export const extractionResultSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("prepared"),
    files: preparedFilesSchema,
    card: bookCardSchema,
  }),
  z.object({ kind: z.literal("unreadable"), failure: documentFailureSchema }),
  z.object({ kind: z.literal("broken"), detail: z.string().max(10_000) }),
]);

export type ExtractionResult = z.infer<typeof extractionResultSchema>;
