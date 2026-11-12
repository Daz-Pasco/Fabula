import {
  type DocumentFailure,
  documentFailureSchema,
  type PersonalDocument,
} from "@fabula/contracts/reader/documents";
import type { DocumentRow } from "./queries";

const failureMessages: Record<DocumentFailure, string> = {
  "no-text":
    "No readable text was found. Scanned pages need text recognition before upload.",
  encoding: "Save the file as UTF-8 text and try again.",
  password: "This PDF requires a password. Upload an unlocked copy.",
  "too-large":
    "This document has too many pages, files or characters. Try a shorter one.",
  "too-heavy": "This document is too long to prepare. Try a shorter one.",
  damaged: "The file is damaged or uses an unsupported format.",
  interrupted: "Preparation was interrupted. Try uploading the file again.",
};

export function describeDocument({
  createdAt,
  failure,
  textId,
  digest,
  cover,
  ...document
}: DocumentRow): PersonalDocument {
  const text = document.state === "ready" ? textId : null;

  return {
    ...document,
    coverUrl:
      text && digest && cover ? `/api/texts/${text}/${digest}/${cover}` : null,
    createdAt: createdAt.toISOString(),
    textId: text,
    failure: failure
      ? failureMessages[documentFailureSchema.parse(failure)]
      : null,
  };
}
