import type { PersonalDocument } from "@fabula/contracts/reader";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@fabula/ui/primitives/dialog";
import { useApp } from "../../../app/context";
import { useStayWhileSending } from "../../../shared/use-stay-while-sending";
import type { DocumentDialogController } from "./document-dialog-controllers";
import { DocumentRename } from "./document-rename";

export function DocumentRenameDialog({
  controller,
}: {
  controller: DocumentDialogController;
}) {
  const { orpc } = useApp();

  return (
    <Dialog
      controller={controller}
      onOpenChange={useStayWhileSending(orpc.reader.documents.rename.key())}
    >
      <DialogContent<PersonalDocument> className="sm:max-w-md">
        {({ payload: document }) => (
          <>
            <DialogHeader>
              <DialogTitle>Rename this document</DialogTitle>
            </DialogHeader>
            {document ? (
              <DocumentRename
                key={document.id}
                document={document}
                onRenamed={() => controller.close()}
              />
            ) : null}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
