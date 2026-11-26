import type { AppOrpc } from "../../app/rpc";

export function recentBooksQuery(orpc: AppOrpc) {
  return orpc.reader.recent.queryOptions({
    input: { pageSize: 12 },
  });
}
