import type { EntryDialogControllers } from "./entry-dialog-controllers";
import { EntryRemovalDialog } from "./removal-dialog";
import { UpdateDialog } from "./update-dialog";

export function EntryDialogs({ update, remove }: EntryDialogControllers) {
  return (
    <>
      <UpdateDialog controller={update} />
      <EntryRemovalDialog controller={remove} />
    </>
  );
}
