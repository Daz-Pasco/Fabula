import type { ReviewListInput } from "@fabula/contracts/community";
import type { Transaction } from "@fabula/db/connection";
import { NotFoundError } from "../../platform/failures";
import { locatePage, pageRange } from "../../platform/paging";
import { toSummary } from "../catalog";
import { selectReader } from "./queries/readers";
import {
  countReviewsOf,
  selectAverage,
  selectFactors,
  selectReviews,
  selectReviewsOf,
} from "./queries/reviews";
import { toOtherReview } from "./review";
import { isAlike, weigh } from "./weight";

type Factors = Awaited<ReturnType<typeof selectFactors>>[number];

const byDate = (a: Factors, b: Factors) =>
  b.createdAt.getTime() - a.createdAt.getTime() || (a.id < b.id ? -1 : 1);

function inOrder(reviews: Factors[], sort: ReviewListInput["sort"]) {
  if (sort === "recent") return reviews.toSorted(byDate);

  return reviews
    .map((factors) => ({ factors, weight: weigh(factors) }))
    .sort((a, b) => b.weight - a.weight || byDate(a.factors, b.factors))
    .map(({ factors }) => factors);
}

export async function listReviews(
  transaction: Transaction,
  userId: string,
  { workId, audience, sort, ...request }: ReviewListInput,
) {
  const visible = await selectFactors(transaction, userId, workId);
  const chosen = visible.filter(
    ({ isFriend }) => audience === "all" || isFriend,
  );
  const page = locatePage(chosen.length, request);
  const { limit, offset } = pageRange(page);
  const shown = inOrder(chosen, sort).slice(offset, offset + limit);
  const rows = new Map(
    (
      await selectReviews(
        transaction,
        userId,
        shown.map(({ id }) => id),
      )
    ).map((row) => [row.review.id, row]),
  );

  return {
    items: shown.flatMap((factors) => {
      const row = rows.get(factors.id);

      return row ? [{ ...toOtherReview(row), isAlike: isAlike(factors) }] : [];
    }),
    ...(await selectAverage(transaction, workId)),
    ...page,
  };
}

export async function listReviewsOf(
  transaction: Transaction,
  userId: string,
  {
    readerId,
    ...request
  }: { readerId: string; page: number; pageSize: number },
) {
  const author = await selectReader(transaction, userId, readerId);

  if (!author) throw new NotFoundError();

  const page = locatePage(
    await countReviewsOf(transaction, author.id, userId),
    request,
  );
  const rows = await selectReviewsOf(
    transaction,
    author.id,
    userId,
    pageRange(page),
  );

  return {
    items: rows.map(({ work, ...row }) => ({
      ...toOtherReview(row),
      work: toSummary(work),
    })),
    ...page,
  };
}
