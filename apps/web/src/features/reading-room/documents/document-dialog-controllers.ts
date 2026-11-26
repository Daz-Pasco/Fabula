import type { PersonalDocument } from "@fabula/contracts/reader";
import { createDialogController } from "@fabula/ui/primitives/dialog";

const createDocumentDialogController = () =>
  createDialogController<PersonalDocument>();

export type DocumentDialogController = ReturnType<
  typeof createDocumentDialogController
>;

export function createDocumentDialogControllers() {
  return {
    rename: createDocumentDialogController(),
    remove: createDocumentDialogController(),
  };
}

export type DocumentDialogControllers = ReturnType<
  typeof createDocumentDialogControllers
>;
