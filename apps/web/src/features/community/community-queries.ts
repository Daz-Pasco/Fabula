import type { ReviewListInput } from "@fabula/contracts/community";
import { keepPreviousData } from "@tanstack/react-query";
import type { AppOrpc } from "../../app/rpc";

export type ReviewSelection = Pick<
  ReviewListInput,
  "audience" | "sort" | "page"
>;

export const firstReviews: ReviewSelection = {
  audience: "all",
  sort: "relevant",
  page: 1,
};

export const bookReviewsQuery = (
  orpc: AppOrpc,
  workId: string,
  selection: ReviewSelection,
) =>
  orpc.community.reviews.list.queryOptions({
    input: { workId, pageSize: 10, ...selection },
    placeholderData: keepPreviousData,
  });

export const ownReviewQuery = (orpc: AppOrpc, workId: string) =>
  orpc.community.reviews.mine.queryOptions({ input: { workId } });

export const readerQuery = (orpc: AppOrpc, readerId: string) =>
  orpc.community.reader.queryOptions({ input: { readerId } });

export const readerReviewsQuery = (
  orpc: AppOrpc,
  readerId: string,
  page: number,
) =>
  orpc.community.reviews.ofReader.queryOptions({
    input: { readerId, page, pageSize: 10 },
  });

export const friendsQuery = (orpc: AppOrpc, page: number) =>
  orpc.community.friends.list.queryOptions({
    input: { page, pageSize: 20 },
  });
