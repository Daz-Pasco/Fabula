import { Button } from "@fabula/ui/primitives/button";

export function LoadFailure({
  message,
  isRetrying,
  onRetry,
}: {
  message: string;
  isRetrying: boolean;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2">
      <p className="text-sm text-muted-foreground">{message}</p>
      <Button
        variant="outline"
        size="sm"
        disabled={isRetrying}
        focusableWhenDisabled
        onClick={onRetry}
      >
        Try again
      </Button>
    </div>
  );
}
