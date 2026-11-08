import { entryAt } from "@fabula/contracts/reader/outline";
import type { Transaction } from "@fabula/db/connection";
import { locatePage, pageRange } from "../../platform/paging";
import { toSummary } from "../catalog";
import { countRecentTexts, selectRecentTexts } from "./queries/texts";

export async function listRecent(
  transaction: Transaction,
  userId: string,
  request: { page: number; pageSize: number },
) {
  const page = locatePage(await countRecentTexts(transaction, userId), request);
  const rows = await selectRecentTexts(transaction, userId, pageRange(page));

  return {
    items: rows.map(({ textId, work, progress, outline, place, savedAt }) => ({
      textId,
      work: toSummary(work),
      progress,
      sectionTitle: entryAt(outline, place)?.title ?? null,
      savedAt: savedAt.toISOString(),
    })),
    ...page,
  };
}
