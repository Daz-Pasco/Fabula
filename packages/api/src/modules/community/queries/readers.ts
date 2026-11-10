import type { Transaction } from "@fabula/db/connection";
import { friendship, user } from "@fabula/db/schema";
import { and, asc, count, eq, ne, or, sql } from "drizzle-orm";

export const between = (userId: string) =>
  or(
    and(
      eq(friendship.requesterId, userId),
      eq(friendship.addresseeId, user.id),
    ),
    and(
      eq(friendship.addresseeId, userId),
      eq(friendship.requesterId, user.id),
    ),
  );

function readers(transaction: Transaction, viewerId: string) {
  return transaction
    .select({
      id: user.id,
      name: user.name,
      since: user.createdAt,
      friendship,
    })
    .from(user)
    .leftJoin(friendship, between(viewerId));
}

export type ReaderRow = Awaited<ReturnType<typeof readers>>[number];

export async function selectReader(
  transaction: Transaction,
  viewerId: string,
  id: string,
) {
  const [row] = await readers(transaction, viewerId).where(eq(user.id, id));

  return row;
}

const mostNamesakes = 20;

export const selectReadersByName = (
  transaction: Transaction,
  viewerId: string,
  name: string,
) =>
  readers(transaction, viewerId)
    .where(
      and(
        eq(sql`lower(${user.name})`, sql`lower(${name})`),
        ne(user.id, viewerId),
      ),
    )
    .orderBy(asc(user.createdAt), asc(user.id))
    .limit(mostNamesakes);

const involves = (userId: string) =>
  or(eq(friendship.requesterId, userId), eq(friendship.addresseeId, userId));

export async function countFriendships(
  transaction: Transaction,
  userId: string,
) {
  const [row] = await transaction
    .select({ total: count() })
    .from(friendship)
    .where(involves(userId));

  return row?.total ?? 0;
}

export function selectFriendships(
  transaction: Transaction,
  userId: string,
  { limit, offset }: { limit: number; offset: number },
) {
  const place = sql`case
    when ${friendship.isAccepted} then 1
    when ${eq(friendship.addresseeId, userId)} then 0
    else 2
  end`;

  return readers(transaction, userId)
    .where(involves(userId))
    .orderBy(asc(place), asc(sql`lower(${user.name})`), asc(user.id))
    .limit(limit)
    .offset(offset);
}

export async function insertRequest(
  transaction: Transaction,
  requesterId: string,
  addresseeId: string,
) {
  const created = await transaction
    .insert(friendship)
    .values({ requesterId, addresseeId })
    .onConflictDoNothing()
    .returning({ requesterId: friendship.requesterId });

  return created.length > 0;
}

export async function acceptRequest(
  transaction: Transaction,
  addresseeId: string,
  requesterId: string,
) {
  await transaction
    .update(friendship)
    .set({ isAccepted: true })
    .where(
      and(
        eq(friendship.requesterId, requesterId),
        eq(friendship.addresseeId, addresseeId),
      ),
    );
}

export async function deleteFriendship(
  transaction: Transaction,
  a: string,
  b: string,
) {
  await transaction
    .delete(friendship)
    .where(
      or(
        and(eq(friendship.requesterId, a), eq(friendship.addresseeId, b)),
        and(eq(friendship.requesterId, b), eq(friendship.addresseeId, a)),
      ),
    );
}
