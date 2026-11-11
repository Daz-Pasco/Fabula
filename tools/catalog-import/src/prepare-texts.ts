import { edition, readerText } from "@fabula/db/schema";
import { catalogFiles } from "@fabula/env/catalog";
import { loadEnvironmentFile } from "@fabula/env/load";
import { prepareDocument, UnreadableDocument } from "@fabula/prepare/convert";
import { publishText } from "@fabula/prepare/publish-text";
import { removeOtherVersions, writeText } from "@fabula/prepare/write-text";
import { eq } from "drizzle-orm";
import { readVerified } from "./files";
import { lockImport } from "./lock";

loadEnvironmentFile();

const { database, release } = await lockImport();
const editions = await database
  .select({
    id: edition.id,
    epubSha256: edition.epubSha256,
    textId: readerText.id,
  })
  .from(edition)
  .leftJoin(readerText, eq(readerText.editionId, edition.id))
  .where(eq(edition.published, true))
  .orderBy(edition.id);

const totals = { added: 0, updated: 0, unchanged: 0 };
const refused: string[] = [];

async function prepareEdition(entry: (typeof editions)[number]) {
  const { id, epubSha256 } = entry;
  const textId = entry.textId ?? id;
  const epub = await readVerified(catalogFiles(id).epub, epubSha256);

  if (!epub) throw new Error("Its EPUB is missing: import the catalog first");

  const text = await prepareDocument("epub", epub);
  const digests = await writeText(textId, text);
  const outcome = await database.transaction((transaction) =>
    publishText(transaction, { editionId: id }, textId, {
      ...digests,
      outline: text.outline,
    }),
  );

  if (outcome === "unchanged")
    await removeOtherVersions(textId, digests.digest);

  return outcome;
}

for (const entry of editions) {
  try {
    totals[await prepareEdition(entry)] += 1;
  } catch (cause) {
    if (!(cause instanceof UnreadableDocument)) {
      throw new Error(`Edition ${entry.id} is not ready`, { cause });
    }

    refused.push(`${entry.id}: ${cause.message}`);
  }
}

await release();

console.log(
  `${totals.added} texts added, ${totals.updated} updated, ${totals.unchanged} unchanged, ${refused.length} refused.`,
);
for (const reason of refused) console.log(reason);
