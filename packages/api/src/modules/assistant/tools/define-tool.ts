import type { AssistantTool } from "@fabula/contracts/assistant";
import { getDatabase, type Transaction } from "@fabula/db/connection";
import { describeFailure } from "@fabula/db/errors";
import type { z } from "zod";
import { failureCode } from "../../../platform/failures";
import { limits } from "../limits";
import { endLiveRun, type LiveRun } from "../live-run";
import { countUse, lockActiveRun } from "../queries/active-run";
import { insertToolCall, saveToolResult } from "../queries/tool-calls";

interface ToolStrategy<Input, Prepared> {
  prepare: (run: LiveRun, input: Input) => Promise<Prepared>;
  apply: (
    transaction: Transaction,
    run: LiveRun,
    prepared: Prepared,
  ) => Promise<unknown>;
  unlocks?: (prepared: Prepared) => AssistantTool | null;
  onSaved?: (run: LiveRun, prepared: Prepared) => void;
  proposes?: boolean;
}

function reserveCall(run: LiveRun, name: AssistantTool, input: unknown) {
  return getDatabase().transaction(async (transaction) => {
    const used = await countUse(transaction, run.id, "toolCalls");

    if (used === undefined) endLiveRun(run, "stopped");
    if (used > limits.toolCalls) endLiveRun(run, "tool_limit");

    return insertToolCall(transaction, { runId: run.id, name, input });
  });
}

class OversizedCallError extends Error {
  override name = "OversizedCallError";
}

function requireSize(call: { input: unknown; result: unknown }) {
  if (Buffer.byteLength(JSON.stringify(call)) > limits.toolCallBytes) {
    throw new OversizedCallError();
  }
}

async function executeTool<Input, Prepared>(
  run: LiveRun,
  name: AssistantTool,
  input: Input,
  { prepare, apply, unlocks, onSaved, proposes }: ToolStrategy<Input, Prepared>,
) {
  const { signal } = run.controller;
  const callId = await reserveCall(run, name, input);

  if (proposes) run.proposals.asked += 1;

  try {
    const prepared = await prepare(run, input);
    const result = await getDatabase().transaction(async (transaction) => {
      if (!(await lockActiveRun(transaction, run.id))) {
        endLiveRun(run, "stopped");
      }

      const applied = await apply(transaction, run, prepared);

      requireSize({ input, result: applied });
      await saveToolResult(transaction, callId, applied);
      signal.throwIfAborted();

      return applied;
    });

    const proposal = unlocks?.(prepared);

    if (proposal) run.unlocked.add(proposal);
    if (proposes) run.proposals.saved += 1;
    onSaved?.(run, prepared);

    return result;
  } catch (error) {
    signal.throwIfAborted();

    const code = failureCode(error);

    if (!code) console.error(`assistant.${name}`, describeFailure(error));

    const result = { error: code ?? "TOOL_FAILED" };

    await getDatabase().transaction((transaction) =>
      saveToolResult(transaction, callId, result),
    );

    return result;
  }
}

export function defineTool<Input extends z.ZodType, Prepared>({
  name,
  description,
  input,
  ...strategy
}: {
  name: AssistantTool;
  description: string;
  input: Input;
} & ToolStrategy<z.output<Input>, Prepared>) {
  return (run: LiveRun) => ({
    name,
    description,
    inputSchema: input,
    execute: (values: z.output<Input>) =>
      executeTool(run, name, values, strategy),
  });
}
