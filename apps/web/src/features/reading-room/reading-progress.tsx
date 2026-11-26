import { cn } from "@fabula/ui/utils/cn";

export const progressText = (progress: number) =>
  `${Math.round(progress * 100)}%`;

export function ReadingProgress({
  progress,
  className,
}: {
  progress: number;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn("h-1 overflow-hidden rounded-full bg-muted", className)}
    >
      <div
        className="h-full rounded-full bg-primary"
        style={{ width: progressText(progress) }}
      />
    </div>
  );
}
