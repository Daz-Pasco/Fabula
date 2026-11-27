import type { AssistantTool } from "@fabula/contracts/assistant";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@fabula/ui/primitives/collapsible";
import { buttonVariants } from "@fabula/ui/variants/button";
import { ChevronDown, Wrench } from "lucide-react";
import { CopyButton } from "./copy-button";
import { toolLabels } from "./tool-labels";

function countSteps(tools: readonly AssistantTool[]) {
  const times = new Map<AssistantTool, number>();

  return tools.map((tool) => {
    const time = (times.get(tool) ?? 0) + 1;
    times.set(tool, time);

    return { tool, key: `${tool}-${time}` };
  });
}

export function RunSteps({
  output,
  tools,
}: {
  output: string;
  tools: readonly AssistantTool[];
}) {
  const copy = output ? (
    <CopyButton
      text={output}
      label="Copy response"
      copiedLabel="Copied response"
      size="icon-xs"
    />
  ) : null;

  if (!tools.length) {
    return copy && <div className="mt-2 flex items-center gap-1">{copy}</div>;
  }

  return (
    <Collapsible className="mt-2">
      <div className="flex items-center gap-1">
        {copy}
        <CollapsibleTrigger
          className={buttonVariants({
            variant: "muted",
            size: "xs",
            className: "group/steps",
          })}
        >
          <Wrench aria-hidden="true" />
          <span className="tabular-nums">
            {tools.length === 1 ? "1 step" : `${tools.length} steps`}
          </span>
          <ChevronDown
            aria-hidden="true"
            className="transition-transform duration-250 ease-glide group-data-open/steps:rotate-180"
          />
        </CollapsibleTrigger>
      </div>
      <CollapsiblePanel>
        <ol className="m-px mt-1.5 flex flex-col divide-y rounded-lg ring-1 ring-foreground/10">
          {countSteps(tools).map(({ key, tool }) => {
            const { icon: Icon, done } = toolLabels[tool];

            return (
              <li
                key={key}
                className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-muted-foreground"
              >
                <Icon aria-hidden="true" className="size-3 shrink-0" />
                <span className="font-medium text-foreground">{done}</span>
              </li>
            );
          })}
        </ol>
      </CollapsiblePanel>
    </Collapsible>
  );
}
