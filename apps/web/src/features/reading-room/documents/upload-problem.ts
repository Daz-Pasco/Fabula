import {
  documentSchema,
  maxDocuments,
  maxUploadBytes,
} from "@fabula/contracts/reader";
import {
  type FileRejection,
  formatFileSize,
} from "@fabula/ui/components/file-input";
import { hasCode } from "../../../shared/rpc-error";

const formats = documentSchema.shape.format.options;

export const acceptedFiles = formats.map((format) => `.${format}`);

export const uploadRules = `${new Intl.ListFormat("en-GB", { type: "disjunction" }).format(formats.map((format) => format.toUpperCase()))}, up to ${formatFileSize(maxUploadBytes)}`;

const wrongType = "Choose an EPUB, TXT or PDF file.";
const tooLarge = `This file is larger than ${formatFileSize(maxUploadBytes)}.`;

export function describeRejection({ reasons }: FileRejection) {
  if (reasons.includes("file-type")) return wrongType;
  if (reasons.includes("file-too-large")) return tooLarge;

  return reasons.includes("too-many-files")
    ? "Upload one file at a time."
    : "This file is empty.";
}

export function isRefused(error: unknown) {
  return (
    hasCode(error, "PAYLOAD_TOO_LARGE") ||
    hasCode(error, "UNSUPPORTED_MEDIA_TYPE") ||
    hasCode(error, "DOCUMENT_LIMIT_REACHED")
  );
}

export function describeUploadFailure(error: unknown, isOnline: boolean) {
  if (hasCode(error, "PAYLOAD_TOO_LARGE")) return tooLarge;
  if (hasCode(error, "UNSUPPORTED_MEDIA_TYPE")) return wrongType;
  if (hasCode(error, "DOCUMENT_LIMIT_REACHED")) {
    return `You have ${maxDocuments} documents. Delete one to upload another.`;
  }
  if (hasCode(error, "TOO_MANY_REQUESTS")) {
    return "Too many uploads. Wait a moment and try again.";
  }

  return isOnline
    ? "Could not finish the upload."
    : "You are offline. Uploads need a connection.";
}
