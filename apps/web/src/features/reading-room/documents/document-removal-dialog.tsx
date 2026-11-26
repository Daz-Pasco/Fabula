import type { PersonalDocument } from "@fabula/contracts/reader";
import { useApp } from "../../../app/context";
import { RemovalDialog, RemovalForm } from "../../../shared/removal-dialog";
import { hasCode } from "../../../shared/rpc-error";
import { useOperation } from "../../../shared/use-operation";
import type { DocumentDialogController } from "./document-dialog-controllers";

export function DocumentRemovalDialog({
  controller,
}: {
  controller: DocumentDialogController;
}) {
  const { orpc } = useApp();

  return (
    <RemovalDialog<PersonalDocument>
      controller={controller}
      mutationKey={orpc.reader.documents.remove.key()}
      title="Delete this document?"
      describe={({ title }) =>
        `“${title}” will be deleted, with your place, bookmarks and notes in it.`
      }
    >
      {({ id }) => (
        <DocumentRemoval
          key={id}
          documentId={id}
          onRemoved={() => controller.close()}
        />
      )}
    </RemovalDialog>
  );
}

function DocumentRemoval({
  documentId,
  onRemoved,
}: {
  documentId: string;
  onRemoved: () => void;
}) {
  const { orpc } = useApp();
  const { run, isPending, isFailed } = useOperation({
    send: async (id: string, operationId) => {
      try {
        return await orpc.reader.documents.remove.call({
          documentId: id,
          operationId,
        });
      } catch (error) {
        if (hasCode(error, "NOT_FOUND")) return null;

        throw error;
      }
    },
    affects: orpc.reader.key(),
    mutationKey: orpc.reader.documents.remove.key(),
  });

  return (
    <RemovalForm
      action="delete"
      failure={isFailed ? "Could not delete the document. Try again." : null}
      isPending={isPending}
      onConfirm={() => run(documentId, { onSaved: onRemoved })}
    />
  );
}
