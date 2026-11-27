import { Button } from "@fabula/ui/primitives/button";

export function EarlierMessages({
  isLoading,
  isFailed,
  isDisabled,
  onLoad,
}: {
  isLoading: boolean;
  isFailed: boolean;
  isDisabled: boolean;
  onLoad: () => void;
}) {
  function describeAction() {
    if (isLoading) return "Loading earlier messages…";

    return isFailed
      ? "Retry loading earlier messages"
      : "Load earlier messages";
  }

  return (
    <div className="mb-4 flex flex-col items-center gap-1.5">
      {isFailed ? (
        <p role="status" className="text-xs text-muted-foreground">
          Could not load earlier messages.
        </p>
      ) : null}
      <Button
        size="sm"
        variant="outline"
        disabled={isDisabled}
        onClick={onLoad}
      >
        {describeAction()}
      </Button>
    </div>
  );
}
