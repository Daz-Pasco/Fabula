import type {
  AssistantMessage,
  AssistantRun,
} from "@fabula/contracts/assistant";
import type { Transaction } from "@fabula/db/connection";
import { ConflictError } from "@fabula/db/errors";
import { NotFoundError, TooManyRequestsError } from "../../platform/failures";
import { lockReader } from "../../platform/lock-reader";
import { countSiteQuestion } from "../../platform/rate-limit";
import { claimMessage } from "./claim-message";
import { limits } from "./limits";
import { toRun } from "./projections";
import { expireRuns, insertRun, selectActiveRun } from "./queries/active-run";
import {
  clearOldMessages,
  countMessages,
  insertMessage,
} from "./queries/messages";
import { selectRun } from "./queries/runs";
import { clearOldToolData } from "./queries/tool-calls";

export async function admitMessage(
  transaction: Transaction,
  userId: string,
  message: AssistantMessage,
): Promise<{ answered: AssistantRun | null }> {
  const { runId, text } = message;

  await lockReader(transaction, userId);
  await expireRuns(transaction, userId);

  const known = await selectRun(transaction, userId, runId);

  if (known) {
    if (known.input !== text || known.state === "active") {
      throw new ConflictError();
    }

    return { answered: toRun(known) };
  }

  if (!(await claimMessage(transaction, userId, runId))) {
    throw new NotFoundError();
  }

  const used = await countMessages(transaction, userId);

  if (
    used.lastMinute >= limits.runsPerMinute ||
    used.lastDay >= limits.runsPerDay
  ) {
    throw new TooManyRequestsError();
  }

  if (await selectActiveRun(transaction, userId)) throw new ConflictError();

  await countSiteQuestion();
  await insertRun(transaction, { id: runId, userId, input: text });
  await insertMessage(transaction, userId);
  await clearOldMessages(transaction, userId);
  await clearOldToolData(transaction, userId);

  return { answered: null };
}
