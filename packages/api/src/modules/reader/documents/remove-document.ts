import type { Transaction } from "@fabula/db/connection";
import { NotFoundError } from "../../../platform/failures";
import { deleteDocument } from "./queries";

export async function removeDocument(
  transaction: Transaction,
  userId: string,
  id: string,
) {
  if (!(await deleteDocument(transaction, userId, id))) {
    throw new NotFoundError();
  }

  return null;
}
