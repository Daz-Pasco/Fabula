import type {
  AssistantTool,
  RunFailureCode,
  RunRecommendation,
} from "@fabula/contracts/assistant";
import { RunFailure } from "./failure";
import { limits } from "./limits";

export interface LiveRun {
  id: string;
  actor: { id: string };
  controller: AbortController;
  unlocked: Set<AssistantTool>;
  entries: Map<string, number>;
  proposals: { asked: number; saved: number };
  recommendations: RunRecommendation[];
}

const liveRuns = new Map<string, LiveRun>();

export function endLiveRun(run: LiveRun, code: RunFailureCode): never {
  const failure = new RunFailure(code);
  run.controller.abort(failure);
  throw failure;
}

export function openLiveRun(
  run: Pick<LiveRun, "id" | "actor">,
  request?: AbortSignal,
) {
  const controller = new AbortController();
  const live: LiveRun = {
    ...run,
    controller,
    unlocked: new Set(),
    entries: new Map(),
    proposals: { asked: 0, saved: 0 },
    recommendations: [],
  };
  const leave = () => controller.abort(new RunFailure("stopped"));
  const timer = setTimeout(
    () => controller.abort(new RunFailure("timeout")),
    limits.seconds * 1000,
  );

  request?.addEventListener("abort", leave, { once: true });
  if (request?.aborted) leave();
  liveRuns.set(run.id, live);

  return {
    live,
    close: () => {
      clearTimeout(timer);
      request?.removeEventListener("abort", leave);
      liveRuns.delete(run.id);
    },
  };
}

export function stopLiveRun(id: string) {
  const live = liveRuns.get(id);
  live?.controller.abort(new RunFailure("stopped"));

  return live !== undefined;
}
