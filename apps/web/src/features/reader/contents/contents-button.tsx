import {
  type PopoverController,
  PopoverTrigger,
} from "@fabula/ui/primitives/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@fabula/ui/primitives/tooltip";
import { buttonVariants } from "@fabula/ui/variants/button";
import { List } from "lucide-react";

export function ContentsButton({
  controller,
}: {
  controller: PopoverController;
}) {
  return (
    <Tooltip delay={160}>
      <TooltipTrigger
        render={
          <PopoverTrigger
            controller={controller}
            aria-label="Contents"
            className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
          />
        }
      >
        <List aria-hidden="true" />
      </TooltipTrigger>
      <TooltipContent side="bottom">Contents</TooltipContent>
    </Tooltip>
  );
}
