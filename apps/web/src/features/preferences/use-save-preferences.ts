import type { PreferencesUpdate } from "@fabula/contracts/preferences";
import { useApp } from "../../app/context";
import { useOperation } from "../../shared/use-operation";

export function useSavePreferences() {
  const { orpc, queryClient } = useApp();
  const { queryKey } = orpc.preferences.get.queryOptions();

  return useOperation({
    send: async (change: PreferencesUpdate, operationId) => {
      const saved = await orpc.preferences.update.call({
        ...change,
        operationId,
      });
      queryClient.setQueryData(queryKey, saved);

      return saved;
    },
    reload: () =>
      queryClient.query(orpc.preferences.get.queryOptions({ staleTime: 0 })),
    affects: orpc.preferences.key(),
    derived: orpc.recommendations.key(),
  });
}
