import type { QueryClient, QueryKey } from "@tanstack/react-query";

interface ChangedData {
  affects: QueryKey;
  derived?: QueryKey;
}

function restartReads(queryClient: QueryClient, queryKey: QueryKey) {
  const reads = queryClient
    .getQueryCache()
    .findAll({ queryKey, fetchStatus: "fetching" });

  for (const read of reads) {
    void read.cancel({ silent: true });
    read.fetch().catch(() => undefined);
  }
}

export function readAgain(
  queryClient: QueryClient,
  { affects, derived }: ChangedData,
) {
  if (derived) {
    queryClient.removeQueries({ queryKey: derived, type: "inactive" });
    restartReads(queryClient, derived);
  }
  restartReads(queryClient, affects);

  return queryClient.invalidateQueries(
    { queryKey: affects },
    { cancelRefetch: false },
  );
}

export async function refreshAfterChange(
  queryClient: QueryClient,
  changed: ChangedData,
  sentAt = Date.now(),
) {
  await readAgain(queryClient, changed);
  void queryClient.resetQueries({
    queryKey: changed.affects,
    type: "active",
    predicate: ({ state }) =>
      state.status === "error" && state.dataUpdatedAt < sentAt,
  });
}
