import { readFile } from "node:fs/promises";
import { Worker } from "node:worker_threads";
import { documentFormats } from "@fabula/contracts/reader/documents";
import { describeFailure } from "@fabula/db/errors";
import { originalFile } from "@fabula/env/reader";
import { addBookCard } from "@fabula/prepare/book-card";
import { prepareDocument, UnreadableDocument } from "@fabula/prepare/convert";
import { writeText } from "@fabula/prepare/write-text";
import type { ExtractionResult } from "./result";

const [documentId = "", formatName, textId = ""] = process.argv.slice(2);

async function extract(): Promise<ExtractionResult> {
  try {
    const format = documentFormats.find((name) => name === formatName);

    if (!format) throw new Error("Unknown format");

    const file = await readFile(originalFile(documentId));
    const { text, card } = await addBookCard(
      format,
      file,
      await prepareDocument(format, file),
    );
    const digests = await writeText(textId, text);

    return {
      kind: "prepared",
      files: {
        ...digests,
        outline: {
          ...text.outline,
          images: text.images.map(({ name }) => name),
        },
      },
      card,
    };
  } catch (error) {
    return error instanceof UnreadableDocument
      ? { kind: "unreadable", failure: error.reason }
      : { kind: "broken", detail: describeFailure(error) };
  }
}

new Worker(new URL("./lifeline.ts", import.meta.url), { execArgv: [] }).unref();

process.once("disconnect", () => process.exit());
process.send?.(await extract(), () => process.disconnect?.());
