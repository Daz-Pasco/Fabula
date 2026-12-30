import { Readable } from "node:stream";
import { loadEnvironmentFile } from "@fabula/env/load";
import { prepareFiles } from "./files";
import { lockImport } from "./lock";
import { type CatalogEntry, readManifest } from "./manifest";
import { publishCatalog } from "./publish";
import { refuseChangedEditions } from "./refuse-changes";

const CONCURRENT_FILES = 4;

loadEnvironmentFile();

const entries = await readManifest();
const { database, release } = await lockImport();

await database.transaction(
  (transaction) => refuseChangedEditions(transaction, entries),
  { accessMode: "read only" },
);

let downloads = 0;

await Readable.from(entries).forEach(
  async (entry: CatalogEntry) => {
    try {
      if (await prepareFiles(entry)) downloads += 1;
    } catch (cause) {
      throw new Error(`Edition ${entry.id} is not ready`, { cause });
    }
  },
  { concurrency: CONCURRENT_FILES },
);

await database.transaction((transaction) =>
  publishCatalog(transaction, entries),
);

await release();

console.log(`${entries.length} editions published, ${downloads} downloaded.`);
