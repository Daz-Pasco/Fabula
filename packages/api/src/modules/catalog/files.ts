import { openAsBlob } from "node:fs";
import { stat } from "node:fs/promises";
import type { CoverWidth } from "@fabula/contracts/catalog";
import type { Transaction } from "@fabula/db/connection";
import { catalogFiles } from "@fabula/env/catalog";
import { coverFile } from "@fabula/env/reader";
import { editionExists } from "./queries";

export async function catalogFileSize(path: string) {
  const file = await stat(path, { throwIfNoEntry: false });

  return file?.isFile() && file.size > 0 ? file.size : null;
}

async function openFile(
  transaction: Transaction,
  editionId: string,
  { locate, type }: { locate: (editionId: string) => string; type: string },
) {
  if (!(await editionExists(transaction, editionId))) return null;

  const path = locate(editionId);

  if ((await catalogFileSize(path)) === null) return null;

  return openAsBlob(path, { type });
}

export function openEpub(transaction: Transaction, editionId: string) {
  return openFile(transaction, editionId, {
    locate: (id) => catalogFiles(id).epub,
    type: "application/epub+zip",
  });
}

export function openCover(
  transaction: Transaction,
  editionId: string,
  width: CoverWidth,
) {
  return openFile(transaction, editionId, {
    locate: (id) => coverFile(id, width),
    type: "image/webp",
  });
}
