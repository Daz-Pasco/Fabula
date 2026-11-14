import type {
  AssistantRun,
  ChatClearing,
  ChatPage,
} from "@fabula/contracts/assistant";
import type { Transaction } from "@fabula/db/connection";
import { z } from "zod";
import { NotFoundError } from "../../platform/failures";
import { lockReader } from "../../platform/lock-reader";
import { claimClearedMessages } from "./claim-message";
import { stopLiveRun } from "./live-run";
import { toRun } from "./projections";
import { deleteNotes } from "./queries/notes";
import { deleteRuns, hasRuns, selectRun, selectRuns } from "./queries/runs";

const pageSize = 20;

export async function readMessages(
  transaction: Transaction,
  userId: string,
  before: string | null,
): Promise<ChatPage> {
  const rows = await selectRuns(transaction, userId, {
    before,
    limit: pageSize + 1,
  });
  const runs = rows.slice(0, pageSize).map(toRun).reverse();

  return {
    runs,
    earlier: rows.length > pageSize ? (runs[0]?.id ?? null) : null,
  };
}

export async function readRun(
  transaction: Transaction,
  userId: string,
  id: string,
): Promise<AssistantRun> {
  const found = await selectRun(transaction, userId, id);

  if (!found) throw new NotFoundError();

  return toRun(found);
}

export const clearingOutcome = z.literal("limit_gone").nullable();

export async function clearChat(
  transaction: Transaction,
  userId: string,
  { through, inFlight }: ChatClearing,
): Promise<z.infer<typeof clearingOutcome>> {
  await lockReader(transaction, userId);

  const deleted = await deleteRuns(transaction, userId, { through, inFlight });
  const deletedIds = new Set(deleted.map(({ id }) => id));

  await claimClearedMessages(
    transaction,
    userId,
    new Set([...through, ...(inFlight ? [inFlight] : []), ...deletedIds]),
  );

  if (deleted.length) await deleteNotes(transaction, userId);
  for (const id of deletedIds) stopLiveRun(id);

  const isLimitGone =
    through.length > 0 && !through.some((id) => deletedIds.has(id));

  return isLimitGone && (await hasRuns(transaction, userId))
    ? "limit_gone"
    : null;
}
