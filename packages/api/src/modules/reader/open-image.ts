import type { Transaction } from "@fabula/db/connection";
import { openText } from "./open-text";
import { openImageFile } from "./text-store";

export interface ImageAddress {
  textId: string;
  digest: string;
  image: string;
}

export async function openImage(
  transaction: Transaction,
  userId: string,
  { textId, digest, image }: ImageAddress,
) {
  const text = await openText(transaction, userId, textId);
  if (text.digest !== digest) return null;
  if (text.source.kind === "personal" && !text.outline.images?.includes(image))
    return null;

  const blob = await openImageFile(text, image);

  return blob ? { blob, isPersonal: text.source.kind === "personal" } : null;
}
