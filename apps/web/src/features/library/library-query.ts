import type { libraryListInput } from "@fabula/contracts/library";
import { onlineManager } from "@tanstack/react-query";
import type { z } from "zod";
import type { AppOrpc } from "../../app/rpc";

export function libraryQuery(
  orpc: AppOrpc,
  input: z.input<typeof libraryListInput>,
) {
  return orpc.library.list.queryOptions({
    input,
  });
}

export function wantToReadQuery(orpc: AppOrpc) {
  return libraryQuery(orpc, { state: "wishlist", pageSize: 12 });
}

export function libraryLoaderOptions() {
  return onlineManager.isOnline()
    ? {}
    : { staleTime: Number.POSITIVE_INFINITY };
}
