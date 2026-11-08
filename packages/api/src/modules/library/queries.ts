import type { LibraryEntry, LibraryListInput } from "@fabula/contracts/library";
import type { Transaction } from "@fabula/db/connection";
import { interaction, libraryEntry } from "@fabula/db/schema";
import { now } from "@fabula/db/time";
import { and, asc, desc, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { workSummaries } from "../catalog";

type Works = ReturnType<typeof workSummaries>;

function entriesWithWork(transaction: Transaction, works: Works) {
  return transaction
    .select()
    .from(libraryEntry)
    .innerJoin(works, eq(works.id, libraryEntry.workId));
}

export type EntryRow = Awaited<ReturnType<typeof entriesWithWork>>[number];

const ownedEntry = (userId: string, id: string) =>
  and(eq(libraryEntry.userId, userId), eq(libraryEntry.id, id));

export async function selectEntry(
  transaction: Transaction,
  userId: string,
  id: string,
) {
  const [row] = await entriesWithWork(
    transaction,
    workSummaries(transaction),
  ).where(ownedEntry(userId, id));

  return row;
}

export async function selectEntryOfWork(
  transaction: Transaction,
  userId: string,
  workId: string,
) {
  const [row] = await entriesWithWork(
    transaction,
    workSummaries(transaction),
  ).where(
    and(eq(libraryEntry.userId, userId), eq(libraryEntry.workId, workId)),
  );

  return row;
}

const shelf = (userId: string, state: LibraryListInput["state"]) =>
  and(
    eq(libraryEntry.userId, userId),
    state ? eq(libraryEntry.state, state) : undefined,
  );

export function countEntries(
  transaction: Transaction,
  userId: string,
  state: LibraryListInput["state"],
) {
  return transaction.$count(libraryEntry, shelf(userId, state));
}

export function selectEntryPage(
  transaction: Transaction,
  userId: string,
  {
    state,
    sort,
    desc: isDescending,
    limit,
    offset,
  }: Pick<LibraryListInput, "state" | "sort" | "desc"> & {
    limit: number;
    offset: number;
  },
) {
  const works = workSummaries(transaction);
  const column = {
    updatedAt: libraryEntry.updatedAt,
    title: works.title,
    rating: libraryEntry.rating,
    state: libraryEntry.state,
  }[sort];

  const unratedLast = sort === "rating" && isDescending;
  return entriesWithWork(transaction, works)
    .where(shelf(userId, state))
    .orderBy(
      ...(unratedLast ? [isNull(libraryEntry.rating)] : []),
      isDescending ? desc(column) : asc(column),
      asc(libraryEntry.id),
    )
    .limit(limit)
    .offset(offset);
}

export async function selectMemberWorkIds(
  transaction: Transaction,
  userId: string,
  workIds: string[],
) {
  const rows = await transaction
    .select({ workId: libraryEntry.workId })
    .from(libraryEntry)
    .where(
      and(
        eq(libraryEntry.userId, userId),
        inArray(libraryEntry.workId, workIds),
      ),
    );

  return rows.map(({ workId }) => workId);
}

export function selectShelf(transaction: Transaction, userId: string) {
  return transaction
    .select({
      workId: libraryEntry.workId,
      state: libraryEntry.state,
      rating: libraryEntry.rating,
    })
    .from(libraryEntry)
    .where(eq(libraryEntry.userId, userId));
}

export function ownRatings(transaction: Transaction, userId: string) {
  return transaction
    .select({ workId: libraryEntry.workId, rating: libraryEntry.rating })
    .from(libraryEntry)
    .where(and(eq(libraryEntry.userId, userId), isNotNull(libraryEntry.rating)))
    .as("own_ratings");
}

export async function selectWorksOnceOpened(
  transaction: Transaction,
  userId: string,
) {
  const rows = await transaction
    .selectDistinct({ workId: interaction.workId })
    .from(interaction)
    .where(
      and(
        eq(interaction.userId, userId),
        inArray(interaction.kind, [
          "reading",
          "completed",
          "abandoned",
          "rating",
        ]),
      ),
    );

  return rows.map(({ workId }) => workId);
}

export async function lockEntry(
  transaction: Transaction,
  userId: string,
  id: string,
) {
  const [entry] = await transaction
    .select()
    .from(libraryEntry)
    .where(ownedEntry(userId, id))
    .for("update");

  return entry;
}

export async function insertEntry(
  transaction: Transaction,
  entry: { userId: string; workId: string; state: LibraryEntry["state"] },
) {
  const created = await transaction
    .insert(libraryEntry)
    .values(entry)
    .onConflictDoNothing({
      target: [libraryEntry.userId, libraryEntry.workId],
    })
    .returning({ id: libraryEntry.id });

  return created.length > 0;
}

export async function writeEntry(
  transaction: Transaction,
  id: string,
  values: Pick<LibraryEntry, "state" | "rating" | "revision">,
) {
  await transaction
    .update(libraryEntry)
    .set({ ...values, updatedAt: now })
    .where(eq(libraryEntry.id, id));
}

export async function deleteEntry(transaction: Transaction, id: string) {
  await transaction.delete(libraryEntry).where(eq(libraryEntry.id, id));
}

export async function insertInteractions(
  transaction: Transaction,
  events: (typeof interaction.$inferInsert)[],
) {
  await transaction.insert(interaction).values(events);
}
