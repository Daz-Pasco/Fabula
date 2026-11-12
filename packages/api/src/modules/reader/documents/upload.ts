import {
  documentReference,
  maxDocuments,
} from "@fabula/contracts/reader/documents";
import { enqueueDocument } from "@fabula/db/reader-jobs";
import { ORPCError } from "@orpc/server";
import { TooManyRequestsError } from "../../../platform/failures";
import { lockReader } from "../../../platform/lock-reader";
import {
  type OperationRequest,
  runOperation,
} from "../../../platform/operations";
import { discardOriginal, saveOriginal } from "./original";
import {
  countDocuments,
  countPendingDocuments,
  insertDocument,
} from "./queries";

const maxPending = 4;

export async function uploadDocument({
  actor,
  path,
  input,
}: OperationRequest & { input: { file: File } }) {
  const { id, title, format, digest } = await saveOriginal(input.file);
  const receiptInput = {
    operationId: input.operationId,
    title,
    format,
    digest,
  };
  let enqueued = false;
  try {
    return await runOperation(
      {
        actor,
        path,
        input: receiptInput,
        result: documentReference,
      },
      async (transaction) => {
        await lockReader(transaction, actor.id);
        if ((await countDocuments(transaction, actor.id)) >= maxDocuments) {
          throw new ORPCError("DOCUMENT_LIMIT_REACHED");
        }
        if (
          (await countPendingDocuments(transaction, actor.id)) >= maxPending
        ) {
          throw new TooManyRequestsError();
        }

        await insertDocument(transaction, {
          id,
          userId: actor.id,
          title,
          format,
        });
        await enqueueDocument(transaction, id);
        enqueued = true;
        return { documentId: id };
      },
    );
  } finally {
    if (!enqueued) await discardOriginal(id);
  }
}
