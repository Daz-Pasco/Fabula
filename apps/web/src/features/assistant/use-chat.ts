import type { ProposalDecision } from "@fabula/contracts/assistant";
import { createScrollAreaController } from "@fabula/ui/primitives/scroll-area";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useApp } from "../../app/context";
import { hasCode } from "../../shared/rpc-error";
import { useOnline } from "../../shared/use-online";
import { describeRefusal } from "./failure-text";
import { messagesQuery, readPages } from "./messages-query";
import { isConfirmed, type Trouble } from "./trouble";
import { useAnswer } from "./use-answer";
import { useClear } from "./use-clear";
import { useDecision } from "./use-decision";
import { useRunOutcome } from "./use-run-outcome";
import { useStop } from "./use-stop";

interface Draft {
  text: string;
  restoredId?: string;
}

const emptyDraft: Draft = { text: "" };

export function useChat({
  isOpen,
  openWorkId,
}: {
  isOpen: boolean;
  openWorkId: string | null;
}) {
  const { orpc, queryClient } = useApp();
  const isOnline = useOnline();
  const [{ text: draft, restoredId }, setDraft] = useState<Draft>(emptyDraft);
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [scroll] = useState(createScrollAreaController);

  const status = useQuery({
    ...orpc.assistant.status.queryOptions(),
    enabled: isOpen,
  });
  const answer = useAnswer();
  const stop = useStop();
  const clearing = useClear();
  const isChangingHistory = answer.isPending || clearing.isPending;
  const messages = useInfiniteQuery({
    ...messagesQuery(orpc),
    select: readPages,
    enabled: isOpen && !isChangingHistory,
    refetchOnReconnect: "always",
    refetchOnWindowFocus: "always",
  });

  const decision = useDecision(messages.data?.runs, messages.hasNextPage);

  const { live, failedId, inFlightId } = answer;
  const saved = messages.data?.runs ?? [];
  const isSaved = (runId: string) => saved.some(({ id }) => id === runId);

  const runs = live
    ? [...saved.filter(({ id }) => id !== live.id), live]
    : saved;
  const activeRun = runs.findLast(({ state }) => state === "active");

  if (
    trouble &&
    isConfirmed(trouble, {
      runs: saved,
      activeId: activeRun?.id,
      hasEarlier: messages.hasNextPage,
    })
  ) {
    setTrouble(null);
  }
  clearing.reconcile({
    runs: saved,
    readAt: messages.dataUpdatedAt,
    fitsOnFirstPage: messages.data?.fitsOnFirstPage ?? false,
  });
  if (failedId && isSaved(failedId)) answer.settleFailed(failedId);
  if (restoredId && isSaved(restoredId)) setDraft(emptyDraft);

  useRunOutcome(isChangingHistory ? undefined : activeRun?.id);
  const isAvailable = status.data?.available === true;
  const isBusy = isChangingHistory || decision.isPending;
  const isLoaded = messages.data !== undefined;
  const isAnswering = activeRun !== undefined;

  function availableCommands() {
    const text = draft.trim();
    const canAsk =
      isOnline && isAvailable && isLoaded && !isBusy && !isAnswering;

    return {
      isRetry: answer.failedText === text,
      canAsk,
      canSend: canAsk && text !== "",
      canStop: isOnline && !stop.isPending,
      canDecide: isOnline && !isBusy,
      canClear:
        isOnline &&
        !clearing.isPending &&
        (clearing.uncertain !== undefined ||
          inFlightId !== undefined ||
          runs.length > 0),
    };
  }

  function describeStatus() {
    if (!isOnline)
      return "You are offline. The chat will update when you reconnect.";
    if (trouble) return trouble.text;
    const isClosing =
      clearing.isRefused &&
      messages.isRefetching &&
      messages.failureCount === 0;
    if (clearing.uncertain && !isClosing) return "Could not clear the chat.";
    if (messages.isError || status.isError) {
      return "Could not load the assistant.";
    }

    return status.data?.available === false
      ? "New messages are unavailable."
      : null;
  }

  return {
    messages,
    scroll,
    runs,
    ended: saved.find(
      ({ id, state }) => id === answer.answeredId && state !== "active",
    ),
    draft,
    notice: describeStatus(),
    isAboutBook: openWorkId !== null,
    isLoaded,
    isAvailable,
    isBusy,
    isAnswering,
    ...availableCommands(),
    expire: () =>
      void queryClient.invalidateQueries({
        queryKey: messagesQuery(orpc).queryKey,
        refetchType: "none",
      }),
    writeDraft: (text: string) => setDraft({ text }),
    send: (text: string) => {
      setTrouble(null);
      setDraft(emptyDraft);
      scroll.scrollToEnd({ behavior: "instant" });
      answer.send({ text: text.trim(), openWorkId }, (error, runId) => {
        setTrouble({ text: describeRefusal(error), sentId: runId });
        setDraft((current) =>
          current.text ? current : { text, restoredId: runId },
        );
      });
    },
    stop: () => {
      if (!activeRun) return;

      setTrouble(null);
      stop.mutate(activeRun.id, {
        onError: () =>
          setTrouble(
            (current) =>
              current ?? {
                text: "Could not confirm that the response stopped. Press Stop again.",
                stoppedId: activeRun.id,
              },
          ),
      });
    },
    decide: (choice: ProposalDecision) => {
      setTrouble(null);
      decision.mutate(choice, {
        onError: (error) => {
          if (hasCode(error, "NOT_FOUND")) return;

          setTrouble({
            text: "Could not confirm your decision. Check your connection and try again.",
            proposalId: choice.proposalId,
          });
        },
      });
    },
    clear: () => {
      if (clearing.uncertain) {
        clearing.clear(clearing.uncertain);
        return;
      }

      setTrouble(null);
      answer.leave();
      setDraft(({ text }) => ({ text }));
      clearing.clear({
        through: saved.slice(-2).map(({ id }) => id),
        inFlight: inFlightId && !isSaved(inFlightId) ? inFlightId : undefined,
      });
    },
  };
}

export type Chat = ReturnType<typeof useChat>;
