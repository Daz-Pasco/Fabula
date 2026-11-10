import type { Transaction } from "@fabula/db/connection";
import { NotFoundError } from "../../platform/failures";
import {
  deleteVote,
  holdVisibleReview,
  insertReport,
  insertVote,
} from "./queries/reviews";

async function requireVisible(
  transaction: Transaction,
  userId: string,
  reviewId: string,
) {
  const review = await holdVisibleReview(transaction, userId, reviewId);

  if (!review) throw new NotFoundError();

  return review;
}

export async function voteReview(
  transaction: Transaction,
  userId: string,
  { id: reviewId, isUseful }: { id: string; isUseful: boolean },
) {
  await requireVisible(transaction, userId, reviewId);
  await (isUseful ? insertVote : deleteVote)(transaction, { reviewId, userId });

  return null;
}

export async function reportReview(
  transaction: Transaction,
  userId: string,
  { id: reviewId }: { id: string },
) {
  const review = await requireVisible(transaction, userId, reviewId);

  await deleteVote(transaction, { reviewId, userId });
  await insertReport(transaction, { ...review, userId });

  return null;
}
