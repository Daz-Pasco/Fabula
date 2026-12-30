import { questionLength } from "@fabula/contracts/reader/limits";
import { MessageComposer } from "@fabula/ui/components/message-composer";
import { Button } from "@fabula/ui/primitives/button";
import { ArrowUp, Square, X } from "lucide-react";

export function CompanionComposer({
  isOpen,
  question,
  quote,
  isPending,
  onWrite,
  onClearQuote,
  onAsk,
  onStop,
}: {
  isOpen: boolean;
  question: string;
  quote: string | null;
  isPending: boolean;
  onWrite: (question: string) => void;
  onClearQuote: () => void;
  onAsk: () => void;
  onStop: () => void;
}) {
  const canAsk = !isPending && question.trim() !== "";

  return (
    <MessageComposer
      isOpen={isOpen}
      aria-label="Question about this text"
      placeholder={quote ? "Ask about this passage…" : "Ask about this book…"}
      maxLength={questionLength}
      value={question}
      onValueChange={onWrite}
      onSubmit={() => {
        if (canAsk) onAsk();
      }}
      above={
        quote ? (
          <div className="mb-1 flex items-start gap-2 border-b px-2 pt-1 pb-2">
            <p className="line-clamp-2 min-w-0 flex-1 text-xs text-muted-foreground">
              “{quote.trim()}”
            </p>
            <Button
              variant="muted"
              size="icon-xs"
              aria-label="Remove passage"
              onClick={onClearQuote}
            >
              <X aria-hidden="true" />
            </Button>
          </div>
        ) : null
      }
    >
      {isPending ? (
        <Button
          key="stop"
          size="icon-sm"
          aria-label="Stop"
          onClick={onStop}
          className="ml-auto rounded-full"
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
          className="ml-auto rounded-full"
        >
          <ArrowUp aria-hidden="true" />
        </Button>
      )}
    </MessageComposer>
  );
}
