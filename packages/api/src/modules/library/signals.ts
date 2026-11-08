import type { Transaction } from "@fabula/db/connection";
import { selectShelf, selectWorksOnceOpened } from "./queries";

export async function readLibrarySignals(
  transaction: Transaction,
  userId: string,
) {
  const shelf = await selectShelf(transaction, userId);
  const opened = await selectWorksOnceOpened(transaction, userId);

  const waiting = new Set(
    shelf
      .filter(({ state, rating }) => state === "wishlist" && rating === null)
      .map(({ workId }) => workId),
  );

  return {
    liked: shelf
      .filter(({ rating }) => rating !== null && rating >= 4)
      .map(({ workId }) => workId),
    known: opened.filter((workId) => !waiting.has(workId)),
  };
}
