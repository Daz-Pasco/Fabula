import type { AssistantTool } from "@fabula/contracts/assistant";
import type { Transaction } from "@fabula/db/connection";
import { assistantRun, assistantToolCall } from "@fabula/db/schema";
import { ago } from "@fabula/db/time";
import { and, eq, inArray, isNotNull, lt, or } from "drizzle-orm";
import { limits } from "../limits";

export async function insertToolCall(
  transaction: Transaction,
  call: { runId: string; name: AssistantTool; input: unknown },
) {
  const [saved] = await transaction
    .insert(assistantToolCall)
    .values(call)
    .returning({ id: assistantToolCall.id });

  if (!saved) throw new Error("The tool call was not saved");

  return saved.id;
}

export async function saveToolResult(
  transaction: Transaction,
  id: number,
  result: unknown,
) {
  await transaction
    .update(assistantToolCall)
    .set({ result })
    .where(eq(assistantToolCall.id, id));
}

export async function clearOldToolData(
  transaction: Transaction,
  userId: string,
) {
  const runs = transaction
    .select({ id: assistantRun.id })
    .from(assistantRun)
    .where(eq(assistantRun.userId, userId));

  await transaction
    .update(assistantToolCall)
    .set({ input: null, result: null })
    .where(
      and(
        inArray(assistantToolCall.runId, runs),
        lt(assistantToolCall.createdAt, ago({ days: limits.toolDataDays })),
        or(
          isNotNull(assistantToolCall.input),
          isNotNull(assistantToolCall.result),
        ),
      ),
    );
}
