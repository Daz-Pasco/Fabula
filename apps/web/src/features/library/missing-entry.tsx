import { DialogClose, DialogFooter } from "@fabula/ui/primitives/dialog";
import { buttonVariants } from "@fabula/ui/variants/button";

export function MissingEntry() {
  return (
    <>
      <p role="alert" className="text-sm text-destructive">
        This entry is no longer in your library.
      </p>
      <DialogFooter>
        <DialogClose className={buttonVariants({ variant: "outline" })}>
          Close
        </DialogClose>
      </DialogFooter>
    </>
  );
}
