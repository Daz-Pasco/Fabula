import type { AssistantRun, Proposal } from "@fabula/contracts/assistant";
import { limits } from "./limits";
import type { RunRow } from "./queries/runs";

type ActionRow = RunRow["actions"][number];
type RunState = AssistantRun["state"];

export function toProposal(action: ActionRow, runState: RunState): Proposal {
  const isOver =
    action.expiresAt.getTime() <= Date.now() ||
    runState === "interrupted" ||
    runState === "failed";

  return {
    id: action.id,
    state: action.state === "proposed" && isOver ? "expired" : action.state,
    summary: action.summary,
    expiresAt: action.expiresAt.toISOString(),
  };
}

function isStale({ state, createdAt }: RunRow) {
  return (
    state === "active" &&
    createdAt.getTime() + limits.staleSeconds * 1000 < Date.now()
  );
}

export function toRun(row: RunRow): AssistantRun {
  const { state, failure } = isStale(row)
    ? ({ state: "interrupted", failure: "expired" } as const)
    : row;

  return {
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    state,
    failure,
    input: row.input,
    output: row.output,
    tools: row.calls.map(({ name }) => name),
    recommendations: row.recommendations,
    proposals: row.actions.map((action) => toProposal(action, state)),
  };
}
