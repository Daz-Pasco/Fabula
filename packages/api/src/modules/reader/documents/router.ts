import { getDatabase, snapshot } from "@fabula/db/connection";
import { z } from "zod";
import { runOperation } from "../../../platform/operations";
import { protectedProcedures } from "../../../platform/procedures";
import { discardOriginal } from "./original";
import { documentStatus, listDocuments } from "./read-documents";
import { removeDocument } from "./remove-document";
import { renameDocument } from "./rename-document";
import { uploadDocument } from "./upload";

const { documents } = protectedProcedures.reader;

export const documentsRouter = {
  upload: documents.upload.handler(({ context: { actor }, path, input }) =>
    uploadDocument({ actor, path, input }),
  ),
  list: documents.list.handler(({ context: { actor }, input }) =>
    getDatabase().transaction(
      (transaction) => listDocuments(transaction, actor.id, input),
      snapshot,
    ),
  ),
  status: documents.status.handler(({ context: { actor }, input }) =>
    getDatabase().transaction(
      (transaction) => documentStatus(transaction, actor.id, input.documentId),
      snapshot,
    ),
  ),
  rename: documents.rename.handler(({ context: { actor }, input, path }) =>
    runOperation({ actor, path, input, result: z.null() }, (transaction) =>
      renameDocument(transaction, actor.id, input),
    ),
  ),
  remove: documents.remove.handler(
    async ({ context: { actor }, input, path }) => {
      await runOperation(
        { actor, path, input, result: z.null() },
        (transaction) =>
          removeDocument(transaction, actor.id, input.documentId),
      );
      await discardOriginal(input.documentId);
      return null;
    },
  ),
};
