import type { Transaction } from "@fabula/db/connection";
import { edition } from "@fabula/db/schema";
import type { CatalogEntry } from "./manifest";

export async function refuseChangedEditions(
  transaction: Transaction,
  entries: CatalogEntry[],
) {
  const manifest = new Map(entries.map((entry) => [entry.id, entry]));
  const published = await transaction
    .select({
      id: edition.id,
      workId: edition.workId,
      epubSha256: edition.epubSha256,
      coverSha256: edition.coverSha256,
    })
    .from(edition);

  for (const { id, workId, epubSha256, coverSha256 } of published) {
    const entry = manifest.get(id);

    if (!entry) continue;

    if (entry.sha256 !== epubSha256 || entry.coverSha256 !== coverSha256) {
      throw new Error(`${id} has different files: give it a new identifier`);
    }

    if (entry.workId !== workId) {
      throw new Error(`${id} was published as ${workId}: it cannot move`);
    }
  }
}
