import {
  type AssistantEvent,
  type AssistantMessage,
  assistantTools,
} from "@fabula/contracts/assistant";
import { chat, type RunFinishedEvent } from "@tanstack/ai";
import { createChatAdapter } from "../../integrations/openai/chat";
import { readContext } from "./context";
import { RunFailure } from "./failure";
import { instructions } from "./instructions";
import { limits } from "./limits";
import { endLiveRun, type LiveRun } from "./live-run";
import { reserveStep } from "./reserve-step";
import { createToolset } from "./tools";

function announceProposals({ proposals: { asked, saved } }: LiveRun) {
  if (saved === 0) {
    return asked === 1
      ? "The requested change could not be prepared."
      : "The requested changes could not be prepared.";
  }
  if (saved < asked) return "Some requested changes could not be prepared.";
  if (saved === 1) return "One proposed change is ready for your review.";

  return `${saved} proposed changes are ready for your review.`;
}

function requireWholeAnswer({ metadata }: RunFinishedEvent) {
  const reason = metadata?.tanstack?.finishReason;

  if (reason === "length") throw new RunFailure("output_limit");
  if (reason === "content_filter") throw new RunFailure("unavailable");
}

export async function* converse(
  run: LiveRun,
  message: AssistantMessage,
): AsyncGenerator<
  Exclude<AssistantEvent, { type: "end" }> | { type: "reset" }
> {
  const { signal } = run.controller;
  const { voice, messages, memory } = await readContext(run, message);

  signal.throwIfAborted();

  const chunks = chat({
    adapter: createChatAdapter({
      maxBytes: limits.requestBytes,
      reserve: async () => {
        if (!(await reserveStep(run, memory))) endLiveRun(run, "stopped");
      },
      fail: (code) => endLiveRun(run, code),
    }),
    abortController: run.controller,
    threadId: run.id,
    runId: run.id,
    systemPrompts: [instructions, voice],
    messages,
    ...createToolset(run),
    agentLoopStrategy: ({ finishReason }) =>
      finishReason !== "length" && run.proposals.asked === 0,
    reasoning: { level: "low" },
    modelOptions: { max_output_tokens: 2048, store: false },
    debug: false,
  });
  let held = "";
  let length = 0;
  let isCallingTools = false;

  try {
    for await (const chunk of chunks) {
      signal.throwIfAborted();

      if (chunk.type === "RUN_ERROR") throw new RunFailure("unavailable");
      if (chunk.type === "RUN_FINISHED") requireWholeAnswer(chunk);
      if (chunk.type === "TOOL_CALL_START") {
        const name = assistantTools.find((tool) => tool === chunk.toolCallName);

        held = "";
        length = 0;
        isCallingTools = true;
        yield name ? { type: "tool", name } : { type: "reset" };
      }
      if (chunk.type === "TOOL_CALL_RESULT") {
        isCallingTools = false;

        for (const recommendation of run.recommendations.splice(0)) {
          yield { type: "recommendation", recommendation };
        }
      }
      if (chunk.type === "TEXT_MESSAGE_CONTENT" && !isCallingTools) {
        held += chunk.delta;
        length += chunk.delta.length;

        if (length > limits.heldLength && !run.unlocked.size) {
          yield { type: "text", text: held };
          held = "";
        }
      }
    }

    signal.throwIfAborted();
  } catch (error) {
    if (held && !run.unlocked.size) yield { type: "text", text: held };
    throw error;
  }

  if (run.proposals.asked) {
    yield { type: "text", text: announceProposals(run) };
  } else if (held) {
    yield { type: "text", text: held };
  } else if (!length) {
    throw new RunFailure("unavailable");
  }
}
