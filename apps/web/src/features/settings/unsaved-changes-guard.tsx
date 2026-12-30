import { useBlocker } from "@tanstack/react-router";
import { DiscardDialog } from "../../shared/discard-dialog";

const alwaysAsk = () => true;

export function UnsavedChangesGuard() {
  const { status, proceed, reset } = useBlocker({
    shouldBlockFn: alwaysAsk,
    withResolver: true,
  });

  return (
    <DiscardDialog
      isOpen={status === "blocked"}
      description="The changes you made here have not been saved."
      onKeep={() => reset?.()}
      onDiscard={() => proceed?.()}
    />
  );
}
