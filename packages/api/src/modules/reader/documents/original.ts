import { createHash, randomUUID } from "node:crypto";
import { mkdir, open, rm } from "node:fs/promises";
import { parse } from "node:path";
import {
  documentFormats,
  maxUploadBytes,
  titleLength,
} from "@fabula/contracts/reader/documents";
import { describeFailure } from "@fabula/db/errors";
import { originalFile, originalsFolder } from "@fabula/env/reader";
import { ORPCError } from "@orpc/server";

function shorten(title: string) {
  const end = new Intl.Segmenter()
    .segment(title)
    .containing(titleLength)?.index;

  return title.slice(0, end).trimEnd();
}

function describe(file: File) {
  if (file.size > maxUploadBytes) throw new ORPCError("PAYLOAD_TOO_LARGE");

  const { name, ext } = parse(file.name.replaceAll("\\", "/"));
  const format = documentFormats.find(
    (item) => item === ext.slice(1).toLowerCase(),
  );
  const title = shorten(name.replace(/\p{Cc}/gu, " ").trim());

  if (!file.size || !format || !title)
    throw new ORPCError("UNSUPPORTED_MEDIA_TYPE");
  return { format, title };
}

export async function discardOriginal(id: string) {
  try {
    await rm(originalFile(id), { force: true });
  } catch (error) {
    console.error("reader.discard", describeFailure(error));
  }
}

export async function createOriginalsFolder() {
  await mkdir(originalsFolder(), { recursive: true, mode: 0o700 });
}

export async function saveOriginal(file: File) {
  const { title, format } = describe(file);
  const id = randomUUID();
  const hash = createHash("sha256");

  async function* contents() {
    for await (const bytes of file.stream()) {
      hash.update(bytes);
      yield bytes;
    }
  }

  await createOriginalsFolder();
  const handle = await open(originalFile(id), "wx", 0o600);
  try {
    try {
      await handle.writeFile(contents());
      await handle.sync();
    } finally {
      await handle.close();
    }

    if (process.platform !== "win32") {
      const directory = await open(originalsFolder(), "r");
      try {
        await directory.sync();
      } finally {
        await directory.close();
      }
    }
    return { id, title, format, digest: hash.digest("hex") };
  } catch (error) {
    await discardOriginal(id);
    throw error;
  }
}
