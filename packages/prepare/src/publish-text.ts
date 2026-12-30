import type { Outline } from "@fabula/contracts/reader/outline";
import type { Transaction } from "@fabula/db/connection";
import { bookmark, readerText, readingPosition } from "@fabula/db/schema";
import { eq } from "drizzle-orm";
import type { TextDigests } from "./write-text";

async function hasSavedPlaces(transaction: Transaction, textId: string) {
  const [position] = await transaction
    .select({ textId: readingPosition.textId })
    .from(readingPosition)
    .where(eq(readingPosition.textId, textId))
    .limit(1);
  const [mark] = await transaction
    .select({ textId: bookmark.textId })
    .from(bookmark)
    .where(eq(bookmark.textId, textId))
    .limit(1);

  return Boolean(position ?? mark);
}

type TextSource = { editionId: string } | { documentId: string };

const comesFrom = (source: TextSource) =>
  "editionId" in source
    ? eq(readerText.editionId, source.editionId)
    : eq(readerText.documentId, source.documentId);

export async function publishText(
  transaction: Transaction,
  source: TextSource,
  textId: string,
  { digest, textDigest, outline }: TextDigests & { outline: Outline },
) {
  const [current] = await transaction
    .select({
      id: readerText.id,
      digest: readerText.digest,
      textDigest: readerText.textDigest,
    })
    .from(readerText)
    .where(comesFrom(source))
    .for("update");

  if (!current) {
    await transaction
      .insert(readerText)
      .values({ id: textId, ...source, digest, textDigest, outline });

    return "added";
  }

  if (current.id !== textId) {
    throw new Error(`Its text is ${current.id}: the files are for another one`);
  }

  if (current.digest === digest) return "unchanged";

  if (
    current.textDigest !== textDigest &&
    (await hasSavedPlaces(transaction, textId))
  ) {
    throw new Error("Its characters changed and readers have places in it");
  }

  await transaction
    .update(readerText)
    .set({ digest, textDigest, outline })
    .where(eq(readerText.id, textId));

  return "updated";
}
