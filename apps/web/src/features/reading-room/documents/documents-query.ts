import type { PersonalDocument } from "@fabula/contracts/reader";
import type { AppOrpc } from "../../../app/rpc";

const pollInterval = 3_000;

export function isInProgress({ state }: Pick<PersonalDocument, "state">) {
  return state === "queued" || state === "processing";
}

export function documentsQuery(orpc: AppOrpc, page: number) {
  return orpc.reader.documents.list.queryOptions({
    input: { page, pageSize: 12 },
    refetchInterval: ({ state: { data } }) =>
      data?.items.some(isInProgress) ? pollInterval : false,
  });
}
