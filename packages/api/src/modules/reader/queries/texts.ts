import type { Transaction } from "@fabula/db/connection";
import {
  edition,
  personalDocument,
  readerText,
  readingPosition,
} from "@fabula/db/schema";
import {
  and,
  count,
  desc,
  eq,
  getColumns,
  inArray,
  isNotNull,
  or,
} from "drizzle-orm";
import { editionSummaries } from "../../catalog";

const readableBy = (userId: string) =>
  or(
    isNotNull(readerText.editionId),
    and(
      eq(personalDocument.userId, userId),
      eq(personalDocument.state, "ready"),
    ),
  );

const documentHeading = {
  id: personalDocument.id,
  title: personalDocument.title,
  author: personalDocument.author,
};

export async function selectText(
  transaction: Transaction,
  userId: string,
  id: string,
) {
  const [row] = await transaction
    .select({
      id: readerText.id,
      digest: readerText.digest,
      textDigest: readerText.textDigest,
      outline: readerText.outline,
      editionId: readerText.editionId,
      document: documentHeading,
    })
    .from(readerText)
    .leftJoin(personalDocument, eq(personalDocument.id, readerText.documentId))
    .where(and(eq(readerText.id, id), readableBy(userId)));

  return row;
}

export async function lockText(transaction: Transaction, id: string) {
  await transaction
    .select({ id: readerText.id })
    .from(readerText)
    .where(eq(readerText.id, id))
    .for("key share");
}

export function selectReadyTexts(
  transaction: Transaction,
  editionIds: string[],
) {
  return transaction
    .select({ editionId: edition.id, textId: readerText.id })
    .from(readerText)
    .innerJoin(edition, eq(edition.id, readerText.editionId))
    .where(inArray(edition.id, editionIds));
}

const recentOf = (userId: string) =>
  and(eq(readingPosition.userId, userId), isNotNull(readerText.editionId));

export async function countRecentTexts(
  transaction: Transaction,
  userId: string,
) {
  const [recent] = await transaction
    .select({ total: count() })
    .from(readingPosition)
    .innerJoin(readerText, eq(readerText.id, readingPosition.textId))
    .where(recentOf(userId));

  return recent?.total ?? 0;
}

export function selectRecentTexts(
  transaction: Transaction,
  userId: string,
  { limit, offset }: { limit: number; offset: number },
) {
  const works = editionSummaries(transaction);

  return transaction
    .select({
      place: {
        section: readingPosition.section,
        offset: readingPosition.offset,
      },
      progress: readingPosition.progress,
      savedAt: readingPosition.savedAt,
      textId: readingPosition.textId,
      outline: readerText.outline,
      work: getColumns(works),
    })
    .from(readingPosition)
    .innerJoin(readerText, eq(readerText.id, readingPosition.textId))
    .innerJoin(works, eq(works.editionId, readerText.editionId))
    .where(recentOf(userId))
    .orderBy(desc(readingPosition.savedAt), readingPosition.textId)
    .limit(limit)
    .offset(offset);
}
