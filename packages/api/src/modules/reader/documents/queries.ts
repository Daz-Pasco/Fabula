import type { Transaction } from "@fabula/db/connection";
import {
  personalDocument,
  readerText,
  readingPosition,
} from "@fabula/db/schema";
import { and, desc, eq, inArray, sql } from "drizzle-orm";

const ownedBy = (userId: string) => eq(personalDocument.userId, userId);
const belongingTo = (userId: string, id: string) =>
  and(ownedBy(userId), eq(personalDocument.id, id));

function documents(transaction: Transaction) {
  return transaction
    .select({
      id: personalDocument.id,
      title: personalDocument.title,
      author: personalDocument.author,
      cover: personalDocument.cover,
      format: personalDocument.format,
      state: personalDocument.state,
      failure: personalDocument.failure,
      createdAt: personalDocument.createdAt,
      textId: readerText.id,
      digest: readerText.digest,
      progress: readingPosition.progress,
    })
    .from(personalDocument)
    .leftJoin(readerText, eq(readerText.documentId, personalDocument.id))
    .leftJoin(
      readingPosition,
      and(
        eq(readingPosition.textId, readerText.id),
        eq(readingPosition.userId, personalDocument.userId),
      ),
    );
}

export type DocumentRow = Awaited<ReturnType<typeof documents>>[number];

export function countDocuments(transaction: Transaction, userId: string) {
  return transaction.$count(personalDocument, ownedBy(userId));
}

const lastTouched = sql`coalesce(${readingPosition.savedAt}, ${personalDocument.createdAt})`;

export function selectDocuments(
  transaction: Transaction,
  userId: string,
  { limit, offset }: { limit: number; offset: number },
) {
  return documents(transaction)
    .where(ownedBy(userId))
    .orderBy(desc(lastTouched), desc(personalDocument.id))
    .limit(limit)
    .offset(offset);
}

export async function selectDocument(
  transaction: Transaction,
  userId: string,
  id: string,
) {
  const [row] = await documents(transaction).where(belongingTo(userId, id));

  return row;
}

export function countPendingDocuments(
  transaction: Transaction,
  userId: string,
) {
  return transaction.$count(
    personalDocument,
    and(
      ownedBy(userId),
      inArray(personalDocument.state, ["queued", "processing"]),
    ),
  );
}

export async function insertDocument(
  transaction: Transaction,
  document: Pick<
    typeof personalDocument.$inferInsert,
    "id" | "userId" | "title" | "format"
  >,
) {
  await transaction.insert(personalDocument).values(document);
}

export async function lockDocument(
  transaction: Transaction,
  userId: string,
  id: string,
) {
  const [row] = await transaction
    .select({ state: personalDocument.state })
    .from(personalDocument)
    .where(belongingTo(userId, id))
    .for("update");

  return row;
}

export async function writeTitle(
  transaction: Transaction,
  id: string,
  title: string,
) {
  await transaction
    .update(personalDocument)
    .set({ title })
    .where(eq(personalDocument.id, id));
}

export async function deleteDocument(
  transaction: Transaction,
  userId: string,
  id: string,
) {
  const deleted = await transaction
    .delete(personalDocument)
    .where(belongingTo(userId, id))
    .returning({ id: personalDocument.id });

  return deleted.length > 0;
}
