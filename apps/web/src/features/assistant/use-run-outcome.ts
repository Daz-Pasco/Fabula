import { skipToken, useQuery } from "@tanstack/react-query";
import { useApp } from "../../app/context";
import { hasCode } from "../../shared/rpc-error";
import {
  forgetCleared,
  updateMessages,
  withUpdatedRun,
} from "./messages-query";

export const runOutcomeKey = "assistant-run-outcome";

export function useRunOutcome(runId: string | undefined) {
  const { orpc, queryClient } = useApp();

  return useQuery({
    queryKey: [runOutcomeKey, runId],
    queryFn:
      runId === undefined
        ? skipToken
        : async ({ signal }) => {
            try {
              const run = await orpc.assistant.run.call({ runId }, { signal });

              signal.throwIfAborted();
              updateMessages(queryClient, orpc, (data) =>
                withUpdatedRun(data, run),
              );
              return run.state;
            } catch (error) {
              if (signal.aborted || !hasCode(error, "NOT_FOUND")) throw error;

              await forgetCleared(queryClient, orpc, ({ id }) => id === runId);
              return null;
            }
          },
    refetchInterval: 5_000,
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
}
