import type { OtherReview, OwnReview } from "@fabula/contracts/community";
import type { Transaction } from "@fabula/db/connection";
import { selectOwnReview, type selectReviews } from "./queries/reviews";

type ReviewRow = Awaited<ReturnType<typeof selectReviews>>[number];

export function toOtherReview({
  review: { revision, createdAt, ...review },
  author,
  isUsefulToMe,
}: ReviewRow): OtherReview {
  return {
    ...review,
    author,
    isUsefulToMe,
    isEdited: revision > 1,
    createdAt: createdAt.toISOString(),
  };
}

export async function readOwnReview(
  transaction: Transaction,
  userId: string,
  workId: string,
): Promise<OwnReview | null> {
  const row = await selectOwnReview(transaction, userId, workId);

  if (!row) return null;

  const { isShown, createdAt, ...review } = row;

  return {
    ...review,
    isHidden: !isShown,
    isEdited: review.revision > 1,
    createdAt: createdAt.toISOString(),
  };
}
