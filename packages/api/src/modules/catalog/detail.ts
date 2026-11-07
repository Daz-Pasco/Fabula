import type { Edition } from "@fabula/contracts/catalog";
import type { Transaction } from "@fabula/db/connection";
import { catalogFiles } from "@fabula/env/catalog";
import { catalogFileSize } from "./files";
import { readWork } from "./work";

async function describeEpub(editionId: string): Promise<Edition["epub"]> {
  const bytes = await catalogFileSize(catalogFiles(editionId).epub);

  return bytes === null
    ? null
    : { url: `/api/editions/${editionId}/epub`, bytes };
}

export async function readDetail(transaction: Transaction, id: string) {
  const found = await readWork(transaction, id);

  if (!found) return null;

  return {
    ...found,
    editions: await Promise.all(
      found.editions.map(async (edition) => ({
        ...edition,
        epub: await describeEpub(edition.id),
      })),
    ),
  };
}
