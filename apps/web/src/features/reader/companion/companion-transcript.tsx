import type { Outline } from "@fabula/contracts/reader/outline";
import type { TextRange } from "@fabula/contracts/reader/text";
import { StarterList } from "@fabula/ui/components/starter-list";
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaViewport,
} from "@fabula/ui/primitives/scroll-area";
import { useAssistantSettings } from "../../../shared/assistant-settings";
import { useOnline } from "../../../shared/use-online";
import { CompanionExchange } from "./companion-exchange";
import { describeAnswer, describeError } from "./describe-answer";
import type { useCompanion } from "./use-companion";

const prompts = ["What has happened so far?", "Who have I met so far?"];

export function CompanionTranscript({
  companion: { exchanges, scroll },
  outline,
  onChoose,
  onOpen,
}: {
  companion: ReturnType<typeof useCompanion>;
  outline: Outline;
  onChoose: (prompt: string) => void;
  onOpen: (passage: TextRange) => void;
}) {
  const isOnline = useOnline();
  const { avoidSpoilers } = useAssistantSettings();
  const latest = exchanges.at(-1);

  function announce() {
    if (latest?.error) return describeError(latest.error, isOnline);

    return latest?.answer
      ? (describeAnswer(latest.answer, avoidSpoilers) ?? "Answer ready.")
      : null;
  }

  return (
    <ScrollArea
      stickToEnd
      controller={scroll}
      className="relative min-h-0 flex-1 mask-t-from-[calc(100%-1.25rem)] mask-b-from-[calc(100%-1.25rem)]"
    >
      <div role="status" className="sr-only">
        {announce()}
      </div>
      <ScrollAreaViewport>
        <ScrollAreaContent className="flex min-h-full flex-col px-5 py-5">
          {exchanges.length ? (
            exchanges.map((exchange) => (
              <CompanionExchange
                key={exchange.id}
                exchange={exchange}
                outline={outline}
                onOpen={onOpen}
              />
            ))
          ) : (
            <div className="flex flex-1 flex-col justify-end py-1">
              <h3 className="text-section">Ask about this book</h3>
              <StarterList
                prompts={prompts}
                isDisabled={false}
                onChoose={onChoose}
              />
            </div>
          )}
        </ScrollAreaContent>
      </ScrollAreaViewport>
    </ScrollArea>
  );
}
