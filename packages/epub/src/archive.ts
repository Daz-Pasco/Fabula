import { ZipEntry } from "node:zlib";
import { UnreadableEpub } from "./errors";

const limits = {
  entries: 5_000,
  entryBytes: 20_000_000,
  bytes: 200_000_000,
};

export interface Archive {
  read: (path: string) => Buffer;
}

function readEntries(file: Buffer) {
  const entries = new Map<string, ZipEntry>();
  let count = 0;
  let bytes = 0;

  try {
    for (const entry of ZipEntry.read(file)) {
      count += 1;
      bytes += entry.size;

      if (count > limits.entries) {
        throw new UnreadableEpub("The archive has too many files", {
          reason: "too-large",
        });
      }
      if (entry.size > limits.entryBytes) {
        throw new UnreadableEpub(`${entry.name} is too large`, {
          reason: "too-large",
        });
      }
      if (bytes > limits.bytes) {
        throw new UnreadableEpub("The archive is too large", {
          reason: "too-large",
        });
      }

      entries.set(entry.name, entry);
    }
  } catch (cause) {
    if (cause instanceof UnreadableEpub) throw cause;

    throw new UnreadableEpub("The archive is damaged", { cause });
  }

  return entries;
}

export function openArchive(file: Buffer): Archive {
  const entries = readEntries(file);

  return {
    read(path) {
      const entry = entries.get(path);

      if (!entry) throw new UnreadableEpub(`The archive has no ${path}`);

      try {
        return entry.contentSync({ maxSize: limits.entryBytes });
      } catch (cause) {
        throw new UnreadableEpub(`The archive has no valid ${path}`, { cause });
      }
    },
  };
}
