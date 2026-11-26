import type {
  AssistantEvent,
  AssistantMessage,
  AssistantRun,
} from "@fabula/contracts/assistant";
import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useApp } from "../../app/context";
import { nextOperation, type Operation } from "../../shared/operation";
import { hasCode } from "../../shared/rpc-error";
import { isRefusal } from "./failure-text";
import {
  messagesQuery,
  retryUnlessMissing,
  updateMessages,
  withRun,
} from "./messages-query";

type Message = Pick<AssistantMessage, "text" | "openWorkId">;

const longestAnswer = 90_000;

function openRun({ operationId, change }: Operation<Message>): AssistantRun {
  return {
    id: operationId,
    createdAt: new Date().toISOString(),
    state: "active",
    failure: null,
    input: change.text,
    output: "",
    tools: [],
    recommendations: [],
    proposals: [],
  };
}

function extendRun(
  run: AssistantRun,
  event: Exclude<AssistantEvent, { type: "end" }>,
): AssistantRun {
  switch (event.type) {
    case "text":
      return { ...run, output: run.output + event.text };
    case "tool":
      return { ...run, output: "", tools: [...run.tools, event.name] };
    case "recommendation":
      return {
        ...run,
        recommendations: [...run.recommendations, event.recommendation],
      };
  }
}

export function useAnswer() {
  const { orpc, queryClient } = useApp();
  const { queryKey } = messagesQuery(orpc);
  const [live, setLive] = useState<AssistantRun | null>(null);
  const [foundId, setFoundId] = useState<string>();
  const [lostId, setLostId] = useState<string>();
  const leaving = useRef<AbortController>(null);

  async function follow(message: AssistantMessage, left: AbortSignal) {
    const events = await orpc.assistant.send.call(message, {
      signal: AbortSignal.any([left, AbortSignal.timeout(longestAnswer)]),
    });

    for await (const event of events) {
      if (event.type === "end") return event.run;
      setLive((run) =>
        run?.id === message.runId ? extendRun(run, event) : run,
      );
    }

    throw new Error("The answer was cut off");
  }

  function findRun(runId: string) {
    return queryClient.query(
      orpc.assistant.run.queryOptions({
        input: { runId },
        retry: retryUnlessMissing,
        staleTime: 0,
        gcTime: 0,
      }),
    );
  }

  const sending = useMutation({
    mutationFn: async ({ operationId: runId, change }: Operation<Message>) => {
      const controller = new AbortController();
      leaving.current = controller;

      try {
        return {
          run: await follow({ ...change, runId }, controller.signal),
          signal: controller.signal,
        };
      } catch (error) {
        if (controller.signal.aborted) throw error;

        const run = await findRun(runId).catch(() => undefined);
        controller.signal.throwIfAborted();

        if (run) return { run, signal: controller.signal };
        throw error;
      }
    },
    onMutate: (operation) => setLive(openRun(operation)),
    onSuccess: async ({ run, signal }) => {
      if (signal.aborted) return;
      await queryClient.cancelQueries({ queryKey });
      if (signal.aborted) return;

      updateMessages(queryClient, orpc, (data) => withRun(data, run));
      void queryClient.invalidateQueries({ queryKey });
    },
    onSettled: (_result, _error, { operationId }) =>
      setLive((run) => (run?.id === operationId ? null : run)),
  });
  const failed =
    sending.isError &&
    !hasCode(sending.error, "NOT_FOUND") &&
    sending.variables.operationId !== foundId
      ? sending.variables
      : undefined;

  return {
    live,
    isPending: sending.isPending,
    failedText: failed?.change.text,
    failedId: failed?.operationId,
    inFlightId:
      live?.id ?? (failed?.operationId === lostId ? lostId : undefined),
    settleFailed: setFoundId,
    answeredId: sending.data?.run.id,
    send: (message: Message, onFailed: (error: Error, runId: string) => void) =>
      sending.mutate(
        nextOperation(
          failed?.change.text === message.text ? failed.change : message,
          failed,
        ),
        {
          onError: (error, { operationId }) => {
            if (!isRefusal(error)) setLostId(operationId);
            onFailed(error, operationId);
          },
        },
      ),
    leave: () => {
      leaving.current?.abort();
      sending.reset();
      setLive(null);
    },
  };
}
