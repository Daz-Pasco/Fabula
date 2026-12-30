import type { DocumentFormat } from "@fabula/contracts/reader/documents";
import { UnreadableEpub } from "@fabula/epub/errors";
import { type PreparedText, prepareEpub } from "@fabula/epub/prepare";
import { UnreadableDocument } from "./errors";
import { preparePdf } from "./pdf";
import { prepareTxt } from "./txt";

export { UnreadableDocument };

function readEpub(file: Buffer) {
  try {
    return prepareEpub(file);
  } catch (cause) {
    throw cause instanceof UnreadableEpub
      ? new UnreadableDocument(cause.reason, cause.message, { cause })
      : cause;
  }
}

export async function prepareDocument(
  format: DocumentFormat,
  bytes: Buffer,
): Promise<PreparedText> {
  switch (format) {
    case "txt":
      return prepareTxt(bytes);
    case "epub":
      return readEpub(bytes);
    case "pdf":
      return preparePdf(bytes);
  }
}
