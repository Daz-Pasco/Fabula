import { Button } from "@fabula/ui/primitives/button";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@fabula/ui/primitives/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@fabula/ui/primitives/tooltip";
import { buttonVariants } from "@fabula/ui/variants/button";
import { Eraser } from "lucide-react";

const whenToClear =
  "Worth it when you change subject or the answers go off track.";

export function ClearChat({
  isDisabled,
  onClear,
}: {
  isDisabled: boolean;
  onClear: () => void;
}) {
  return (
    <Popover>
      <Tooltip delay={160}>
        <TooltipTrigger
          render={
            <PopoverTrigger
              aria-label="Clear chat"
              disabled={isDisabled}
              focusableWhenDisabled
              className={buttonVariants({ variant: "muted", size: "icon-sm" })}
            />
          }
        >
          <Eraser aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent
          side="bottom"
          className="max-w-60 flex-col items-start gap-0.5"
        >
          Clear chat
          <span className="font-normal text-muted-foreground">
            {whenToClear}
          </span>
        </TooltipContent>
      </Tooltip>
      <PopoverContent align="end" className="w-72 gap-3">
        <div className="grid gap-1.5">
          <PopoverTitle className="text-label">Clear the chat?</PopoverTitle>
          <p className="text-muted-foreground">
            {whenToClear} The messages are deleted for good. Your library and
            interests stay.
          </p>
        </div>
        <div className="flex justify-end gap-2">
          <PopoverClose
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            Keep
          </PopoverClose>
          <PopoverClose
            render={
              <Button variant="destructive" size="sm" onClick={onClear} />
            }
          >
            Clear chat
          </PopoverClose>
        </div>
      </PopoverContent>
    </Popover>
  );
}
