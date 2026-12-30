import { useApp } from "../../app/context";
import { StartOver } from "../../shared/operation";
import { hasCode } from "../../shared/rpc-error";
import { useOperation } from "../../shared/use-operation";

export type Addition = "ready" | "adding" | "failed" | "saved";

export function useAddBook({
  workId,
  isSaved,
}: {
  workId: string;
  isSaved: boolean;
}) {
  const { orpc } = useApp();
  const addition = useOperation({
    send: async (change: { workId: string }, operationId, isRepeated) => {
      try {
        return await orpc.library.add.call({ ...change, operationId });
      } catch (error) {
        if (isRepeated && hasCode(error, "NOT_FOUND")) {
          throw new StartOver(change);
        }
        throw error;
      }
    },
    affects: orpc.library.key(),
    derived: orpc.recommendations.key(),
  });

  function currentState(): Addition {
    if (isSaved) return "saved";
    if (addition.isPending) return "adding";

    return addition.isFailed ? "failed" : "ready";
  }

  return {
    state: currentState(),
    add: (onFailed?: () => void) => addition.run({ workId }, { onFailed }),
  };
}
