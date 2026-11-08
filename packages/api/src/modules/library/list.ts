import type { LibraryListInput } from "@fabula/contracts/library";
import type { Transaction } from "@fabula/db/connection";
import { locatePage, pageRange } from "../../platform/paging";
import { toEntry } from "./entry";
import { countEntries, selectEntryPage } from "./queries";

export async function listLibrary(
  transaction: Transaction,
  userId: string,
  { state, sort, desc, ...request }: LibraryListInput,
) {
  const page = locatePage(
    await countEntries(transaction, userId, state),
    request,
  );
  const rows = await selectEntryPage(transaction, userId, {
    state,
    sort,
    desc,
    ...pageRange(page),
  });

  return { items: rows.map(toEntry), ...page };
}
