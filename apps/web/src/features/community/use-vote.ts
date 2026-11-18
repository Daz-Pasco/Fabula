import type { OtherReview } from "@fabula/contracts/community";
import { useApp } from "../../app/context";
import { useOperation } from "../../shared/use-operation";

export function useVote({ id }: Pick<OtherReview, "id">) {
  const { orpc, queryClient } = useApp();

  function showVote(isUseful: boolean) {
    queryClient.setQueriesData(
      { queryKey: orpc.community.reviews.list.key(), type: "active" },
      (
        data:
          | Awaited<ReturnType<typeof orpc.community.reviews.list.call>>
          | undefined,
      ) =>
        data && {
          ...data,
          items: data.items.map((review) =>
            review.id === id && review.isUsefulToMe !== isUseful
              ? {
                  ...review,
                  isUsefulToMe: isUseful,
                  useful: review.useful + (isUseful ? 1 : -1),
                }
              : review,
          ),
        },
    );
  }

  return useOperation({
    send: async ({ isUseful }: { isUseful: boolean }, operationId) => {
      await orpc.community.reviews.vote.call({ id, isUseful, operationId });
      showVote(isUseful);
    },
    affects: orpc.community.reviews.ofReader.key(),
    derived: orpc.community.reviews.list.key(),
  });
}
