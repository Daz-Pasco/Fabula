import type {
  AssistantEvent,
  AssistantMessage,
  AssistantRun,
  RunFailureCode,
} from "@fabula/contracts/assistant";
import { getDatabase } from "@fabula/db/connection";
import { describeFailure } from "@fabula/db/errors";
import { NotFoundError } from "../../platform/failures";
import { converse } from "./converse";
import { RunFailure, toFailureCode } from "./failure";
import { limits } from "./limits";
import { openLiveRun } from "./live-run";
import { toRun } from "./projections";
import { closeRun } from "./queries/active-run";
import { selectRun } from "./queries/runs";

function stateAfter(failure: RunFailureCode | null) {
  if (failure === null) return "completed";

  return failure === "stopped" || failure === "expired"
    ? "interrupted"
    : "failed";
}

function saveEnding(
  userId: string,
  id: string,
  { failure, output }: { failure: RunFailureCode | null; output: string },
): Promise<AssistantRun> {
  return getDatabase().transaction(async (transaction) => {
    await closeRun(transaction, id, {
      state: stateAfter(failure),
      failure,
      output,
    });

    const saved = await selectRun(transaction, userId, id);

    if (!saved) throw new NotFoundError();

    return toRun(saved);
  });
}

export async function* writeAnswer(
  actor: { id: string },
  message: AssistantMessage,
  request?: AbortSignal,
): AsyncGenerator<AssistantEvent> {
  const { runId: id } = message;
  const { live, close } = openLiveRun({ id, actor }, request);
  let failure: RunFailureCode | null = "stopped";
  let output = "";
  let run: AssistantRun;

  try {
    for await (const event of converse(live, message)) {
      if (event.type === "text") {
        if (output.length + event.text.length > limits.outputLength) {
          throw new RunFailure("output_limit");
        }
        output += event.text;
      } else if (event.type !== "recommendation") {
        output = "";
      }
      if (event.type !== "reset") yield event;
    }
    failure = null;
  } catch (error) {
    const { signal } = live.controller;
    failure = toFailureCode(signal.aborted ? signal.reason : error);
  } finally {
    live.controller.abort(new RunFailure("stopped"));
    try {
      run = await saveEnding(actor.id, id, { failure, output }).catch(
        (error: unknown) => {
          console.error("assistant.ending", describeFailure(error));
          throw error;
        },
      );
    } finally {
      close();
    }
  }

  yield { type: "end", run };
}

export async function* repeatAnswer(
  run: AssistantRun,
): AsyncGenerator<AssistantEvent> {
  yield { type: "end", run };
}
