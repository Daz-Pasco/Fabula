import { cn } from "@fabula/ui/utils/cn";

export function BrandMark({ className }: { className?: string }) {
  return (
    <img
      src="/brand/fabula-mark.svg"
      alt=""
      width={64}
      height={64}
      className={cn("size-8 shrink-0", className)}
    />
  );
}
