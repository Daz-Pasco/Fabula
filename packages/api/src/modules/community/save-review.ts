import type {
  OwnReview,
  ReviewDraft,
  ReviewSave,
} from "@fabula/contracts/community";
import type { Transaction } from "@fabula/db/connection";
import { ConflictError } from "@fabula/db/errors";
import { insertLibraryWork, updateLibraryEntry } from "../library";
import { insertReview, lockOwnReview, writeReview } from "./queries/reviews";
import { readOwnReview } from "./review";

async function recordInLibrary(
  transaction: Transaction,
  userId: string,
  workId: string,
  { state, rating }: ReviewDraft,
) {
  const author = { userId, origin: "reader" } as const;
  const { entry } = await insertLibraryWork(transaction, author, workId);

  await updateLibraryEntry(transaction, author, {
    id: entry.id,
    expectedRevision: entry.revision,
    state,
    rating,
  });
}

export async function saveReview(
  transaction: Transaction,
  userId: string,
  { workId, expectedRevision, ...draft }: ReviewSave,
): Promise<OwnReview> {
  const current = await lockOwnReview(transaction, userId, workId);

  if ((current?.revision ?? null) !== expectedRevision) {
    throw new ConflictError();
  }

  if (current?.state !== draft.state || current.rating !== draft.rating) {
    await recordInLibrary(transaction, userId, workId, draft);
  }

  if (current) {
    await writeReview(transaction, current.id, {
      ...draft,
      revision: current.revision + 1,
    });
  } else if (!(await insertReview(transaction, { ...draft, userId, workId }))) {
    throw new ConflictError();
  }

  const saved = await readOwnReview(transaction, userId, workId);

  if (!saved) throw new Error("The review was not saved");

  return saved;
}
