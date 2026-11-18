import type { ReviewSave } from "@fabula/contracts/community";
import { useApp } from "../../app/context";
import { readAgain } from "../../shared/refresh-after-change";
import { useOperation } from "../../shared/use-operation";

export function useSaveReview() {
  const { orpc, queryClient } = useApp();

  return useOperation({
    send: async (change: ReviewSave, operationId) => {
      try {
        return await orpc.community.reviews.save.call({
          ...change,
          operationId,
        });
      } finally {
        void readAgain(queryClient, {
          affects: orpc.library.key(),
          derived: orpc.recommendations.key(),
        });
      }
    },
    reload: async ({ workId }) => ({
      review: await orpc.community.reviews.mine.call({ workId }),
    }),
    affects: orpc.community.reviews.key(),
    mutationKey: orpc.community.reviews.save.key(),
  });
}
