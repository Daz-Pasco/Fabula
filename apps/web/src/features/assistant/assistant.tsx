import type { AssistantRun } from "@fabula/contracts/assistant";
import { DotCard } from "@fabula/ui/components/dot-card";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { useAssistantSettings } from "../../shared/assistant-settings";
import { useIsDesktop } from "../../shared/use-is-desktop";
import { ClearChat } from "./clear-chat";
import { Composer } from "./composer";
import { Transcript } from "./transcript";
import { useChat } from "./use-chat";

function needsApproval({ proposals }: AssistantRun) {
  return proposals.some(({ state }) => state === "proposed");
}

function describe(
  name: string,
  isAnswering: boolean,
  unread: AssistantRun | null,
) {
  if (isAnswering) return `Open ${name}, which is answering`;
  if (!unread) return `Ask ${name}`;

  return needsApproval(unread)
    ? `Open ${name}, which needs your approval`
    : `Open ${name}, which has answered`;
}

export function Assistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [seen, setSeen] = useState<string>();
  const isDesktop = useIsDesktop();
  const { color, face, name } = useAssistantSettings();
  const { workId } = useParams({ strict: false });
  const chat = useChat({ isOpen, openWorkId: workId ?? null });
  const { ended, isAnswering } = chat;
  const unread = !isOpen && ended && ended.id !== seen ? ended : null;

  function show(open: boolean) {
    if (open) chat.expire();
    else setSeen(ended?.id);
    setIsOpen(open);
  }

  return (
    <DotCard
      color={color}
      face={face}
      name={name}
      label={describe(name, isAnswering, unread)}
      isOpen={isOpen}
      onOpenChange={show}
      isBusy={isAnswering}
      badge={unread && (needsApproval(unread) ? "attention" : "done")}
      modal={!isDesktop}
      actions={<ClearChat isDisabled={!chat.canClear} onClear={chat.clear} />}
    >
      <Transcript
        chat={chat}
        isOpen={isOpen}
        onOpenBook={() => {
          if (!isDesktop) show(false);
        }}
      />
      <Composer chat={chat} isOpen={isOpen} />
    </DotCard>
  );
}
