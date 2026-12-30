import type { ReviewDraft } from "@fabula/contracts/community";
import type { Transaction } from "@fabula/db/connection";
import {
  friendship,
  review,
  reviewReport,
  reviewVote,
  user,
} from "@fabula/db/schema";
import {
  and,
  avg,
  count,
  desc,
  eq,
  exists,
  getColumns,
  gte,
  inArray,
  isNotNull,
  lt,
  ne,
  not,
  sql,
} from "drizzle-orm";
import { type AnyPgColumn, alias } from "drizzle-orm/pg-core";
import { workSummaries } from "../../catalog";
import { ownRatings } from "../../library";
import { votesToCount } from "../weight";
import { between } from "./readers";

const reportsToHide = 3;

type TextColumn = AnyPgColumn<{ data: string }>;
type Written = { userId: TextColumn; workId: TextColumn };

const votesOf = (transaction: Transaction, id: TextColumn) =>
  transaction.$count(reviewVote, eq(reviewVote.reviewId, id));

const reportsOf = ({ userId, workId }: Written) =>
  and(eq(reviewReport.authorId, userId), eq(reviewReport.workId, workId));

const isShown = (transaction: Transaction, written: Written) =>
  lt(transaction.$count(reviewReport, reportsOf(written)), reportsToHide);

const hasVoted = (transaction: Transaction, userId: string) =>
  exists(
    transaction
      .select({ found: sql`1` })
      .from(reviewVote)
      .where(
        and(eq(reviewVote.reviewId, review.id), eq(reviewVote.userId, userId)),
      ),
  );

const hasReported = (transaction: Transaction, userId: string) =>
  exists(
    transaction
      .select({ found: sql`1` })
      .from(reviewReport)
      .where(and(reportsOf(review), eq(reviewReport.userId, userId))),
  );

const visibleTo = (transaction: Transaction, userId: string) =>
  and(
    ne(review.userId, userId),
    isShown(transaction, review),
    not(hasReported(transaction, userId)),
  );

function tastes(transaction: Transaction, userId: string) {
  const ratings = ownRatings(transaction, userId);
  const distance = sql`abs(${review.rating} - ${ratings.rating})`;

  return transaction
    .select({
      authorId: review.userId,
      shared: count().as("shared"),
      distance: avg(distance).mapWith(Number).as("distance"),
    })
    .from(review)
    .innerJoin(ratings, eq(ratings.workId, review.workId))
    .groupBy(review.userId)
    .as("tastes");
}

export function selectFactors(
  transaction: Transaction,
  userId: string,
  workId: string,
) {
  const taste = tastes(transaction, userId);
  const other = alias(review, "other_review");
  const praised = transaction
    .select({ count: count() })
    .from(other)
    .where(
      and(
        eq(other.userId, review.userId),
        ne(other.id, review.id),
        isShown(transaction, other),
        gte(votesOf(transaction, other.id), votesToCount),
      ),
    );

  return transaction
    .select({
      id: review.id,
      state: review.state,
      createdAt: review.createdAt,
      isFriend: isNotNull(friendship.requesterId).mapWith(Boolean),
      useful: votesOf(transaction, review.id),
      shared: sql<number>`coalesce(${taste.shared}, 0)`.mapWith(Number),
      distance: taste.distance,
      authorUseful: sql<number>`${praised}`.mapWith(Number),
    })
    .from(review)
    .innerJoin(user, eq(user.id, review.userId))
    .leftJoin(friendship, and(friendship.isAccepted, between(userId)))
    .leftJoin(taste, eq(taste.authorId, review.userId))
    .where(and(eq(review.workId, workId), visibleTo(transaction, userId)));
}

const reviewColumns = (transaction: Transaction) => ({
  id: review.id,
  rating: review.rating,
  state: review.state,
  body: review.body,
  hasSpoilers: review.hasSpoilers,
  revision: review.revision,
  createdAt: review.createdAt,
  useful: votesOf(transaction, review.id),
});

const otherColumns = (transaction: Transaction, userId: string) => ({
  review: reviewColumns(transaction),
  author: {
    id: user.id,
    name: user.name,
    isFriend: isNotNull(friendship.requesterId).mapWith(Boolean),
  },
  isUsefulToMe: hasVoted(transaction, userId).mapWith(Boolean),
});

export function selectReviews(
  transaction: Transaction,
  userId: string,
  ids: string[],
) {
  return transaction
    .select(otherColumns(transaction, userId))
    .from(review)
    .innerJoin(user, eq(user.id, review.userId))
    .leftJoin(friendship, and(friendship.isAccepted, between(userId)))
    .where(inArray(review.id, ids));
}

export async function selectAverage(transaction: Transaction, workId: string) {
  const [row] = await transaction
    .select({ average: avg(review.rating).mapWith(Number), count: count() })
    .from(review)
    .where(and(eq(review.workId, workId), isShown(transaction, review)));

  return row ?? { average: null, count: 0 };
}

const onPageOf = (transaction: Transaction, authorId: string, userId: string) =>
  and(
    eq(review.userId, authorId),
    authorId === userId ? undefined : visibleTo(transaction, userId),
  );

export function countReviewsOf(
  transaction: Transaction,
  authorId: string,
  userId: string,
) {
  return transaction.$count(review, onPageOf(transaction, authorId, userId));
}

export function selectReviewsOf(
  transaction: Transaction,
  authorId: string,
  userId: string,
  { limit, offset }: { limit: number; offset: number },
) {
  const works = workSummaries(transaction);

  return transaction
    .select({
      ...otherColumns(transaction, userId),
      work: getColumns(works),
    })
    .from(review)
    .innerJoin(user, eq(user.id, review.userId))
    .innerJoin(works, eq(works.id, review.workId))
    .leftJoin(friendship, and(friendship.isAccepted, between(userId)))
    .where(onPageOf(transaction, authorId, userId))
    .orderBy(desc(review.createdAt), desc(review.id))
    .limit(limit)
    .offset(offset);
}

const ownReview = (userId: string, workId: string) =>
  and(eq(review.userId, userId), eq(review.workId, workId));

export async function selectOwnReview(
  transaction: Transaction,
  userId: string,
  workId: string,
) {
  const [row] = await transaction
    .select({
      ...reviewColumns(transaction),
      isShown: isShown(transaction, review).mapWith(Boolean),
    })
    .from(review)
    .where(ownReview(userId, workId));

  return row;
}

export async function lockOwnReview(
  transaction: Transaction,
  userId: string,
  workId: string,
) {
  const [row] = await transaction
    .select()
    .from(review)
    .where(ownReview(userId, workId))
    .for("update");

  return row;
}

export async function lockReviewById(
  transaction: Transaction,
  userId: string,
  id: string,
) {
  const [row] = await transaction
    .select({ id: review.id, revision: review.revision })
    .from(review)
    .where(and(eq(review.id, id), eq(review.userId, userId)))
    .for("update");

  return row;
}

export async function insertReview(
  transaction: Transaction,
  values: ReviewDraft & { userId: string; workId: string },
) {
  const created = await transaction
    .insert(review)
    .values(values)
    .onConflictDoNothing({ target: [review.userId, review.workId] })
    .returning({ id: review.id });

  return created.length > 0;
}

export async function writeReview(
  transaction: Transaction,
  id: string,
  {
    rating,
    state,
    body,
    hasSpoilers,
    revision,
  }: ReviewDraft & {
    revision: number;
  },
) {
  await transaction
    .update(review)
    .set({ rating, state, body, hasSpoilers, revision })
    .where(eq(review.id, id));
}

export async function deleteReview(transaction: Transaction, id: string) {
  await transaction.delete(review).where(eq(review.id, id));
}

export async function holdVisibleReview(
  transaction: Transaction,
  userId: string,
  id: string,
) {
  const [held] = await transaction
    .select({ authorId: review.userId, workId: review.workId })
    .from(review)
    .where(and(eq(review.id, id), visibleTo(transaction, userId)))
    .for("key share");

  return held;
}

export async function insertVote(
  transaction: Transaction,
  vote: { reviewId: string; userId: string },
) {
  await transaction.insert(reviewVote).values(vote).onConflictDoNothing();
}

export async function deleteVote(
  transaction: Transaction,
  { reviewId, userId }: { reviewId: string; userId: string },
) {
  await transaction
    .delete(reviewVote)
    .where(
      and(eq(reviewVote.reviewId, reviewId), eq(reviewVote.userId, userId)),
    );
}

export async function insertReport(
  transaction: Transaction,
  report: { authorId: string; workId: string; userId: string },
) {
  await transaction.insert(reviewReport).values(report).onConflictDoNothing();
}
