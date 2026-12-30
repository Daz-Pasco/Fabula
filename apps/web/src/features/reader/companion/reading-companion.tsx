import type { ReadableText } from "@fabula/contracts/reader";
import type { Question } from "@fabula/contracts/reader/companion";
import type { TextPoint, TextRange } from "@fabula/contracts/reader/text";
import { DotCard } from "@fabula/ui/components/dot-card";
import { type Ref, useImperativeHandle, useState } from "react";
import { useAssistantSettings } from "../../../shared/assistant-settings";
import { useIsDesktop } from "../../../shared/use-is-desktop";
import type { Passage } from "../page/use-text-selection";
import { CompanionComposer } from "./companion-composer";
import { CompanionTranscript } from "./companion-transcript";
import { emptyDraft, type QuestionDraft, toQuestion } from "./question-draft";
import type { useCompanion } from "./use-companion";

export interface CompanionHandle {
  explain: () => void;
  writeAbout: () => void;
}

export function ReadingCompanion({
  ref,
  text,
  companion,
  passage,
  readTo,
  onOpen,
}: {
  ref: Ref<CompanionHandle>;
  text: ReadableText;
  companion: ReturnType<typeof useCompanion>;
  passage: Passage | null;
  readTo: () => TextPoint;
  onOpen: (passage: TextRange) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [written, setWritten] = useState(emptyDraft);
  const [isNoteDue, setIsNoteDue] = useState(false);
  const isDesktop = useIsDesktop();
  const { color, face, name, avoidSpoilers } = useAssistantSettings();
  const draft = { ...written, protect: written.protect ?? avoidSpoilers };

  function ask(action: Question["action"], asked: QuestionDraft) {
    companion.ask(
      {
        ...toQuestion(asked, passage?.range ?? null),
        action,
        readTo: readTo(),
      },
      (asked.mode === "passage" && passage?.text) || null,
      () =>
        setWritten((current) =>
          current.question
            ? current
            : { ...current, mode: asked.mode, question: asked.question },
        ),
    );
  }

  useImperativeHandle(ref, () => ({
    explain: () => {
      setIsOpen(true);
      if (companion.exchanges.length === 0) setIsNoteDue(true);
      if (!draft.question) setWritten({ ...written, mode: "passage" });

      ask("ask", {
        ...draft,
        mode: "passage",
        question: "Explain this passage.",
      });
    },
    writeAbout: () => {
      setIsOpen(true);
      setWritten((current) => ({ ...current, mode: "passage" }));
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
        isNoteDue={isNoteDue}
        onChoose={(question) =>
          ask("ask", { ...draft, mode: "spoiler-free", question })
        }
        onOpen={(range) => {
          setIsOpen(false);
          onOpen(range);
        }}
      />
      <CompanionComposer
        isOpen={isOpen}
        draft={draft}
        selected={passage?.text ?? null}
        isPending={companion.isPending}
        onChange={(change) =>
          setWritten((current) => ({ ...current, ...change }))
        }
        onAsk={(action) => {
          ask(action, draft);
          setWritten({ ...written, question: "" });
        }}
        onStop={companion.stop}
      />
    </DotCard>
  );
}
