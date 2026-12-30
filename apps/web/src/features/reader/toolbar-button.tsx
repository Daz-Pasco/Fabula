import { Button } from "@fabula/ui/primitives/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@fabula/ui/primitives/tooltip";
import type { ReactNode, Ref } from "react";

export function ToolbarButton({
  ref,
  label,
  isDisabled,
  onClick,
  children,
}: {
  ref?: Ref<HTMLButtonElement>;
  label: string;
  isDisabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip delay={160}>
      <TooltipTrigger
        render={
          <Button
            ref={ref}
            aria-label={label}
            variant="ghost"
            size="icon-sm"
            disabled={isDisabled}
            focusableWhenDisabled
            onClick={onClick}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}
