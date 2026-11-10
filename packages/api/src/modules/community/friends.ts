import type { Reader } from "@fabula/contracts/community";
import type { Transaction } from "@fabula/db/connection";
import { ConflictError } from "@fabula/db/errors";
import { NotFoundError } from "../../platform/failures";
import { locatePage, pageRange } from "../../platform/paging";
import {
  acceptRequest,
  countFriendships,
  deleteFriendship,
  insertRequest,
  selectFriendships,
  selectReader,
} from "./queries/readers";
import { toReader } from "./relation";

export async function listFriends(
  transaction: Transaction,
  userId: string,
  request: { page: number; pageSize: number },
) {
  const page = locatePage(await countFriendships(transaction, userId), request);
  const rows = await selectFriendships(transaction, userId, pageRange(page));

  return { items: rows.map((row) => toReader(row, userId)), ...page };
}

export async function addFriend(
  transaction: Transaction,
  userId: string,
  readerId: string,
): Promise<Reader["relation"]> {
  const other = await selectReader(transaction, userId, readerId);

  if (!other) throw new NotFoundError();
  if (other.id === userId) throw new ConflictError();
  if (await insertRequest(transaction, userId, other.id)) return "sent";

  await acceptRequest(transaction, userId, other.id);

  const current = await selectReader(transaction, userId, readerId);

  if (!current) throw new NotFoundError();

  return toReader(current, userId).relation;
}

export async function removeFriend(
  transaction: Transaction,
  userId: string,
  readerId: string,
): Promise<Reader["relation"]> {
  const other = await selectReader(transaction, userId, readerId);

  if (!other) throw new NotFoundError();

  await deleteFriendship(transaction, userId, other.id);

  return "none";
}
