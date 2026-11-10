import type { ReviewRemoval } from "@fabula/contracts/community";
import type { Transaction } from "@fabula/db/connection";
import { nextRevision } from "@fabula/db/revision";
import { NotFoundError } from "../../platform/failures";
import { deleteReview, lockReviewById } from "./queries/reviews";

export async function removeReview(
  transaction: Transaction,
  userId: string,
  { id, expectedRevision }: ReviewRemoval,
) {
  const review = await lockReviewById(transaction, userId, id);

  if (!review) throw new NotFoundError();

  nextRevision(review.revision, expectedRevision);
  await deleteReview(transaction, id);

  return null;
}
