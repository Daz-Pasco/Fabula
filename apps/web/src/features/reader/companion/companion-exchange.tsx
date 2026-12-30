import type { Outline } from "@fabula/contracts/reader/outline";
import type { TextRange } from "@fabula/contracts/reader/text";
import { DriveLoader } from "@fabula/ui/components/drive-loader";
import { MessageBubble } from "@fabula/ui/components/message-bubble";
import { useAssistantSettings } from "../../../shared/assistant-settings";
import { useOnline } from "../../../shared/use-online";
import { AnswerText } from "./answer-text";
import { describeAnswer, describeError } from "./describe-answer";
import type { Exchange } from "./use-companion";

export function CompanionExchange({
  exchange: { question, quote, answer, error },
  outline,
  onOpen,
}: {
  exchange: Exchange;
  outline: Outline;
  onOpen: (passage: TextRange) => void;
}) {
  const isOnline = useOnline();
  const { avoidSpoilers } = useAssistantSettings();
  const status =
    (answer && describeAnswer(answer, avoidSpoilers)) ??
    (error && describeError(error, isOnline));

  return (
    <article className="mb-6 last:mb-0">
      <MessageBubble>
        {quote ? (
          <span className="mb-1 line-clamp-3 border-l-2 border-foreground/20 pl-2 text-xs whitespace-normal text-muted-foreground">
            {quote}
          </span>
        ) : null}
        {question.question}
      </MessageBubble>
      <div className="mt-3 flex min-w-0 flex-col gap-3 text-sm">
        {answer || error ? null : <DriveLoader label="Reading passages" />}
        {status ? (
          <p className="text-xs text-muted-foreground">{status}</p>
        ) : null}
        {answer ? (
          <AnswerText answer={answer} outline={outline} onOpen={onOpen} />
        ) : null}
      </div>
    </article>
  );
}
