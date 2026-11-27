import type { AppOrpc } from "../../app/rpc";

export function recommendationsQuery(orpc: AppOrpc) {
  return orpc.recommendations.list.queryOptions({ input: {} });
}
