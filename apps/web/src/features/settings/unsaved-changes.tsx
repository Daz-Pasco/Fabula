import { Swap } from "@fabula/ui/components/swap";
import { Button } from "@fabula/ui/primitives/button";

export function UnsavedChanges({
  isSaving,
  canSave = true,
  onDiscard,
  onSave,
}: {
  isSaving: boolean;
  canSave?: boolean;
  onDiscard: () => void;
  onSave: () => void;
}) {
  return (
    <section
      aria-label="Unsaved changes"
      className="sticky bottom-4 z-20 mr-14 flex animate-rise flex-wrap items-center justify-end gap-2 rounded-xl bg-popover p-2.5 pl-4 shadow-lg ring-1 ring-foreground/10"
    >
      <p className="mr-auto text-label">Unsaved changes</p>
      <Button variant="ghost" disabled={isSaving} onClick={onDiscard}>
        Discard
      </Button>
      <Button
        disabled={isSaving || !canSave}
        focusableWhenDisabled
        onClick={onSave}
      >
        <Swap
          state={isSaving ? "saving" : "ready"}
          options={{ ready: "Save", saving: "Saving…" }}
        />
      </Button>
    </section>
  );
}
