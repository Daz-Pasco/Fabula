import { Button } from "@fabula/ui/primitives/button";

export function ReaderCheckFailed({
  isRetrying,
  onRetry,
}: {
  isRetrying: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground max-md:justify-center">
      <p role="status">Could not check if this book opens in the reader.</p>
      <Button
        variant="outline"
        size="xs"
        disabled={isRetrying}
        focusableWhenDisabled
        onClick={onRetry}
      >
        Try again
      </Button>
    </div>
  );
}
