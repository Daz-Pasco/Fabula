import type { Question } from "@fabula/contracts/reader/companion";
import { questionLength } from "@fabula/contracts/reader/limits";
import { MessageComposer } from "@fabula/ui/components/message-composer";
import { Button } from "@fabula/ui/primitives/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@fabula/ui/primitives/tooltip";
import { ArrowUp, Square, TextSearch } from "lucide-react";
import { ModeOptions } from "./mode-options";
import { ModeSelect } from "./mode-select";
import type { QuestionDraft } from "./question-draft";

export function CompanionComposer({
  isOpen,
  draft,
  selected,
  isPending,
  onChange,
  onAsk,
  onStop,
}: {
  isOpen: boolean;
  draft: QuestionDraft;
  selected: string | null;
  isPending: boolean;
  onChange: (change: Partial<QuestionDraft>) => void;
  onAsk: (action: Question["action"]) => void;
  onStop: () => void;
}) {
  const canAsk =
    !isPending &&
    draft.question.trim() !== "" &&
    (draft.mode !== "passage" || selected !== null);

  return (
    <MessageComposer
      isOpen={isOpen}
      aria-label="Question about this text"
      placeholder="Ask about this book…"
      maxLength={questionLength}
      value={draft.question}
      onValueChange={(question) => onChange({ question })}
      onSubmit={() => {
        if (canAsk) onAsk("ask");
      }}
      above={
        <ModeOptions draft={draft} selected={selected} onChange={onChange} />
      }
    >
      <ModeSelect mode={draft.mode} onChange={(mode) => onChange({ mode })} />
      <Tooltip delay={160}>
        <TooltipTrigger
          render={
            <Button
              variant="muted"
              size="icon-sm"
              aria-label="Find passages"
              disabled={!canAsk}
              focusableWhenDisabled
              onClick={() => onAsk("find")}
              className="rounded-full"
            />
          }
        >
          <TextSearch aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent>Find passages</TooltipContent>
      </Tooltip>
      {isPending ? (
        <Button
          key="stop"
          size="icon-sm"
          aria-label="Stop"
          onClick={onStop}
          className="rounded-full"
        >
          <Square aria-hidden="true" className="size-2.5 fill-current" />
        </Button>
      ) : (
        <Button
          key="ask"
          type="submit"
          variant={canAsk ? "default" : "secondary"}
          size="icon-sm"
          aria-label="Ask"
          disabled={!canAsk}
          className="rounded-full"
        >
          <ArrowUp aria-hidden="true" />
        </Button>
      )}
    </MessageComposer>
  );
}
