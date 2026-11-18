import { useApp } from "../../app/context";
import { useOperation } from "../../shared/use-operation";

type Step = "add" | "remove";

export function useFriendship(readerId: string) {
  const { orpc } = useApp();

  return useOperation({
    send: ({ step }: { step: Step }, operationId) =>
      orpc.community.friends[step].call({ readerId, operationId }),
    affects: orpc.community.key(),
    mutationKey: orpc.community.friends.key(),
  });
}
