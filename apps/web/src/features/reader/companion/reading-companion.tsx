import type { ReadableText } from "@fabula/contracts/reader";
import type { TextPoint, TextRange } from "@fabula/contracts/reader/text";
import { DotCard } from "@fabula/ui/components/dot-card";
import { type Ref, useImperativeHandle, useState } from "react";
import { useAssistantSettings } from "../../../shared/assistant-settings";
import { useIsDesktop } from "../../../shared/use-is-desktop";
import type { Passage } from "../page/use-text-selection";
import { CompanionComposer } from "./companion-composer";
import { CompanionTranscript } from "./companion-transcript";
import type { useCompanion } from "./use-companion";

export interface CompanionHandle {
  explain: (passage: Passage) => void;
  writeAbout: (passage: Passage) => void;
}

export function ReadingCompanion({
  ref,
  text,
  companion,
  readTo,
  onOpen,
}: {
  ref: Ref<CompanionHandle>;
  text: ReadableText;
  companion: ReturnType<typeof useCompanion>;
  readTo: () => TextPoint;
  onOpen: (passage: TextRange) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [passage, setPassage] = useState<Passage | null>(null);
  const isDesktop = useIsDesktop();
  const { color, face, name } = useAssistantSettings();

  function ask(asked: string, about: Passage | null, onFailed?: () => void) {
    companion.ask(
      {
        question: asked,
        readTo: readTo(),
        ...(about && { selection: about.range }),
      },
      about?.text ?? null,
      onFailed,
    );
  }

  useImperativeHandle(ref, () => ({
    explain: (selected) => {
      setIsOpen(true);
      ask("Explain this passage.", selected);
    },
    writeAbout: (selected) => {
      setIsOpen(true);
      setPassage(selected);
    },
  }));

  return (
    <DotCard
      color={color}
      face={face}
      name={name}
      about="Reading companion"
      label="Reading companion"
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      isBusy={companion.isPending}
      modal={!isDesktop}
    >
      <CompanionTranscript
        companion={companion}
        outline={text.outline}
        onChoose={(prompt) => ask(prompt, null)}
        onOpen={(range) => {
          setIsOpen(false);
          onOpen(range);
        }}
      />
      <CompanionComposer
        isOpen={isOpen}
        question={question}
        quote={passage?.text ?? null}
        isPending={companion.isPending}
        onWrite={setQuestion}
        onClearQuote={() => setPassage(null)}
        onAsk={() => {
          ask(question.trim(), passage, () => {
            setQuestion((current) => current || question);
            setPassage((current) => current ?? passage);
          });
          setQuestion("");
          setPassage(null);
        }}
        onStop={companion.stop}
      />
    </DotCard>
  );
}
