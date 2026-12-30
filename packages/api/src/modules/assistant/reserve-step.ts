import { getDatabase } from "@fabula/db/connection";
import { lockReader } from "../../platform/lock-reader";
import { limits } from "./limits";
import { endLiveRun, type LiveRun } from "./live-run";
import { isMemoryCurrent, type Memory } from "./memory";
import { countUse } from "./queries/active-run";

export async function reserveStep(run: LiveRun, memory: Memory) {
  const used = await getDatabase().transaction(async (transaction) => {
    await lockReader(transaction, run.actor.id);

    return (await isMemoryCurrent(transaction, run.actor.id, memory))
      ? countUse(transaction, run.id, "steps")
      : null;
  });

  if (used === null) return false;
  if (used === undefined) endLiveRun(run, "stopped");
  if (used > limits.steps) endLiveRun(run, "step_limit");

  return true;
}
