import type { Transaction } from "@fabula/db/connection";
import { NotFoundError } from "../../platform/failures";
import { stopLiveRun } from "./live-run";
import { closeRun } from "./queries/active-run";
import { selectRun } from "./queries/runs";

export async function stopRun(
  transaction: Transaction,
  userId: string,
  id: string,
) {
  const run = await selectRun(transaction, userId, id);

  if (!run) throw new NotFoundError();

  if (!stopLiveRun(id)) {
    await closeRun(transaction, id, {
      state: "interrupted",
      failure: "stopped",
      output: run.output,
    });
  }
}
