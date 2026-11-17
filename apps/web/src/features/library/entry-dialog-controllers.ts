import type { LibraryEntry } from "@fabula/contracts/library";
import { createDialogController } from "@fabula/ui/primitives/dialog";

export const createEntryDialogController = () =>
  createDialogController<LibraryEntry>();

export type EntryDialogController = ReturnType<
  typeof createEntryDialogController
>;

export function createEntryDialogControllers() {
  return {
    update: createEntryDialogController(),
    remove: createEntryDialogController(),
  };
}

export type EntryDialogControllers = ReturnType<
  typeof createEntryDialogControllers
>;
