import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@fabula/ui/primitives/popover";
import { buttonVariants } from "@fabula/ui/variants/button";
import { Info } from "lucide-react";

export function MethodInfo({ children }: { children: string }) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label="How these books are chosen"
        className={buttonVariants({ variant: "muted", size: "icon-xs" })}
      >
        <Info aria-hidden="true" className="size-3.5" />
      </PopoverTrigger>
      <PopoverContent className="gap-1.5">
        <PopoverTitle className="text-label">
          How these books are chosen
        </PopoverTitle>
        <p className="text-muted-foreground">{children}</p>
      </PopoverContent>
    </Popover>
  );
}
