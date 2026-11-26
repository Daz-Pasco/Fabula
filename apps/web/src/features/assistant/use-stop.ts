import { useMutation } from "@tanstack/react-query";
import { useApp } from "../../app/context";
import { hasCode } from "../../shared/rpc-error";
import { forgetCleared, hasRun, messagesQuery } from "./messages-query";

export function useStop() {
  const { orpc, queryClient } = useApp();
  const { queryKey } = messagesQuery(orpc);

  return useMutation({
    mutationFn: (runId: string) => orpc.assistant.stop.call({ runId }),
    onMutate: (runId) => hasRun(queryClient.getQueryData(queryKey), runId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: async (error, runId, wasInChat) => {
      if (wasInChat && hasCode(error, "NOT_FOUND")) {
        await forgetCleared(queryClient, orpc, ({ id }) => id === runId);
      }
    },
  });
}
