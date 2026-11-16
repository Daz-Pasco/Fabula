import type { AppOrpc } from "../../app/rpc";

export function membershipQuery(orpc: AppOrpc, workIds: string[]) {
  return orpc.library.membership.queryOptions({ input: { workIds } });
}
