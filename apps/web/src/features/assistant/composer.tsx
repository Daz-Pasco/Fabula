import { maxMessageLength } from "@fabula/contracts/assistant";
import { MessageComposer } from "@fabula/ui/components/message-composer";
import { Button } from "@fabula/ui/primitives/button";
import { ArrowUp, RotateCcw, Square } from "lucide-react";
import type { Chat } from "./use-chat";

export function Composer({ chat, isOpen }: { chat: Chat; isOpen: boolean }) {
  const { draft, notice, isAvailable, isAnswering, isRetry, canSend } = chat;
  const invitation = chat.isAboutBook
    ? "Ask about this book…"
    : "Ask about your next book…";

  return (
    <MessageComposer
      isOpen={isOpen}
      aria-label="Message the assistant"
      placeholder={isAvailable ? invitation : undefined}
      readOnly={!isAvailable}
      maxLength={maxMessageLength}
      value={draft}
      onValueChange={chat.writeDraft}
      onSubmit={() => {
        if (canSend) chat.send(draft);
      }}
    >
      <span role="status" className="min-w-0 text-2xs text-muted-foreground">
        {notice ?? "Changes need your approval."}
      </span>
      {isAnswering ? (
        <Button
          key="stop"
          size="sm"
          aria-label="Stop response"
          disabled={!chat.canStop}
          onClick={chat.stop}
          className="rounded-full"
        >
          <Square aria-hidden="true" className="size-2.5 fill-current" />
          Stop
        </Button>
      ) : isRetry ? (
        <Button
          key="retry"
          type="submit"
          size="sm"
          aria-label="Retry previous message"
          disabled={!canSend}
          className="rounded-full"
        >
          <RotateCcw aria-hidden="true" />
          Retry
        </Button>
      ) : (
        <Button
          key="send"
          type="submit"
          variant={canSend ? "default" : "secondary"}
          size="icon-sm"
          aria-label="Send message"
          disabled={!canSend}
          className="rounded-full"
        >
          <ArrowUp aria-hidden="true" />
        </Button>
      )}
    </MessageComposer>
  );
}
