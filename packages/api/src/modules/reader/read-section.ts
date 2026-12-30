import type { Transaction } from "@fabula/db/connection";
import { NotFoundError } from "../../platform/failures";
import { openVersion } from "./open-text";
import { readSectionFile } from "./text-store";

export async function readSection(
  transaction: Transaction,
  userId: string,
  {
    textId,
    digest,
    section,
  }: { textId: string; digest: string; section: number },
) {
  const text = await openVersion(transaction, userId, textId, digest);

  if (section >= text.outline.sections.length) throw new NotFoundError();

  return readSectionFile(text, section);
}
