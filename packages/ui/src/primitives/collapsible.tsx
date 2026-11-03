import { CollapsiblePanel as PanelPrimitive } from "@ui-sdk/react/collapsible";
import type { ComponentProps } from "react";

export { Collapsible, CollapsibleTrigger } from "@ui-sdk/react/collapsible";

export function CollapsiblePanel(
  props: Omit<ComponentProps<typeof PanelPrimitive>, "className">,
) {
  return (
    <PanelPrimitive
      className="h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-250 ease-glide data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0"
      {...props}
    />
  );
}
