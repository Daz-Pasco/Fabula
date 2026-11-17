import { Button } from "@fabula/ui/primitives/button";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { ReactNode } from "react";

const icons = { asc: ArrowUp, desc: ArrowDown, none: ArrowUpDown };

export function SortButton({
  direction,
  onToggle,
  children,
}: {
  direction: "asc" | "desc" | false;
  onToggle: ((event: unknown) => void) | undefined;
  children: ReactNode;
}) {
  const Icon = icons[direction || "none"];

  return (
    <Button
      variant="ghost"
      size="xs"
      className="-ml-2 text-muted-foreground"
      onClick={onToggle}
    >
      {children}
      <Icon
        key={direction || "none"}
        aria-hidden="true"
        data-icon="inline-end"
        className={direction ? "animate-pop-in" : "opacity-50"}
      />
    </Button>
  );
}
