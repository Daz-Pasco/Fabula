import type { Transaction } from "@fabula/db/connection";
import { NotFoundError } from "../../../platform/failures";
import { locatePage, pageRange } from "../../../platform/paging";
import { describeDocument } from "./describe-document";
import { countDocuments, selectDocument, selectDocuments } from "./queries";

export async function listDocuments(
  transaction: Transaction,
  userId: string,
  request: { page: number; pageSize: number },
) {
  const page = locatePage(await countDocuments(transaction, userId), request);
  const rows = await selectDocuments(transaction, userId, pageRange(page));

  return { ...page, items: rows.map(describeDocument) };
}

export async function documentStatus(
  transaction: Transaction,
  userId: string,
  id: string,
) {
  const row = await selectDocument(transaction, userId, id);

  if (!row) throw new NotFoundError();

  return describeDocument(row);
}
