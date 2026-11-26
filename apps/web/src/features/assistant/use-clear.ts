import type { AssistantRun, ChatClearing } from "@fabula/contracts/assistant";
import { useState } from "react";
import { useApp } from "../../app/context";
import { hasCode } from "../../shared/rpc-error";
import { useOperation } from "../../shared/use-operation";
import { afterClearing, messagesQuery } from "./messages-query";

interface Saved {
  runs: readonly AssistantRun[];
  readAt: number;
  fitsOnFirstPage: boolean;
}

export function useClear() {
  const { orpc, queryClient } = useApp();
  const { queryKey } = messagesQuery(orpc);
  const [settledId, setSettledId] = useState<string>();

  const { run, failed, error, isPending } = useOperation({
    send: async (clearing: ChatClearing, operationId) => {
      await queryClient.cancelQueries({ queryKey });
      const cleared = await orpc.assistant.clear.call({
        ...clearing,
        operationId,
      });

      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, (data) =>
        afterClearing(data, clearing),
      );

      return cleared;
    },
    affects: queryKey,
  });
  const uncertain = failed?.operationId === settledId ? undefined : failed;
  const isRefused = hasCode(error, "CONFLICT");

  return {
    isPending,
    uncertain: uncertain?.change,
    isRefused,
    reconcile: ({ runs, readAt, fitsOnFirstPage }: Saved) => {
      if (!uncertain || readAt < uncertain.sentAt) return;

      const { through, inFlight } = uncertain.change;
      const named = new Set([...through, inFlight]);
      if (runs.some(({ id }) => named.has(id))) return;
      if (fitsOnFirstPage || isRefused) setSettledId(uncertain.operationId);
    },
    clear: (clearing: ChatClearing) => run(clearing),
  };
}
