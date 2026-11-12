import type { Transaction } from "@fabula/db/connection";
import { ConflictError } from "@fabula/db/errors";
import { NotFoundError } from "../../../platform/failures";
import { lockDocument, writeTitle } from "./queries";

export async function renameDocument(
  transaction: Transaction,
  userId: string,
  { documentId, title }: { documentId: string; title: string },
) {
  const document = await lockDocument(transaction, userId, documentId);

  if (!document) throw new NotFoundError();
  if (document.state === "queued" || document.state === "processing") {
    throw new ConflictError();
  }

  await writeTitle(transaction, documentId, title);

  return null;
}
