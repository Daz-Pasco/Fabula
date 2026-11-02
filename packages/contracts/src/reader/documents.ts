import { oc } from "@orpc/contract";
import { z } from "zod";
import { pageInput, paginated } from "../shared/pagination";
import { operationId } from "../shared/writes";
import { imageNameSchema } from "./outline";

export const maxUploadBytes = 25 * 1024 * 1024;
export const maxDocuments = 50;
export const documentFormats = ["epub", "txt", "pdf"] as const;
export type DocumentFormat = (typeof documentFormats)[number];
export const documentStates = [
  "queued",
  "processing",
  "ready",
  "failed",
] as const;

const unreadableReasons = [
  "no-text",
  "damaged",
  "encoding",
  "password",
  "too-large",
] as const;
export type UnreadableReason = (typeof unreadableReasons)[number];

export const documentFailureSchema = z.enum([
  ...unreadableReasons,
  "too-heavy",
  "interrupted",
]);
export type DocumentFailure = z.infer<typeof documentFailureSchema>;

export const titleLength = 200;

export const bookCardSchema = z.object({
  title: z.string().min(1).max(titleLength).nullable(),
  author: z.string().min(1).max(titleLength).nullable(),
  cover: imageNameSchema.nullable(),
});

export type BookCard = z.infer<typeof bookCardSchema>;

export const documentTitle = z.string().trim().min(1).max(titleLength);

export const documentSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  author: z.string().nullable(),
  coverUrl: z.string().nullable(),
  format: z.enum(documentFormats),
  state: z.enum(documentStates),
  textId: z.string().nullable(),
  progress: z.number().min(0).max(1).nullable(),
  failure: z.string().nullable(),
  createdAt: z.iso.datetime(),
});

export type PersonalDocument = z.infer<typeof documentSchema>;
export const documentReference = z.object({ documentId: z.uuid() });

export const documentsContract = {
  upload: oc
    .errors({
      PAYLOAD_TOO_LARGE: {},
      UNSUPPORTED_MEDIA_TYPE: {},
      CONFLICT: {},
      TOO_MANY_REQUESTS: {},
      DOCUMENT_LIMIT_REACHED: {},
    })
    .input(z.object({ operationId, file: z.file() }))
    .output(documentReference),
  list: oc.input(pageInput).output(paginated(documentSchema)),
  status: oc
    .errors({ NOT_FOUND: {} })
    .input(documentReference)
    .output(documentSchema),
  rename: oc
    .errors({ NOT_FOUND: {}, CONFLICT: {} })
    .input(documentReference.extend({ title: documentTitle, operationId }))
    .output(z.null()),
  remove: oc
    .errors({ NOT_FOUND: {}, CONFLICT: {} })
    .input(documentReference.extend({ operationId }))
    .output(z.null()),
};
