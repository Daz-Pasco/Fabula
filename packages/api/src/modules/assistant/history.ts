import type { ModelMessage } from "@tanstack/ai";
import { limits } from "./limits";
import { toProposal } from "./projections";
import type { RunRow } from "./queries/runs";

const lengthOf = ({ input, output }: RunRow) => input.length + output.length;

function countSitting(runs: readonly RunRow[], now: number) {
  const pause = limits.pauseHours * 3_600_000;
  const start = runs.findIndex(
    ({ createdAt }, index) =>
      (runs[index - 1]?.createdAt.getTime() ?? now) - createdAt.getTime() >
      pause,
  );

  return start === -1 ? runs.length : start;
}

function countFitting(runs: readonly RunRow[], maxLength: number) {
  let length = 0;
  const end = runs.findIndex((run) => {
    length += lengthOf(run);
    return length > maxLength;
  });

  return end === -1 ? runs.length : end;
}

export function selectRecent(runs: readonly RunRow[], now: number) {
  const sitting = runs.slice(0, countSitting(runs, now));
  const fits =
    sitting.length <= limits.historyRuns &&
    countFitting(sitting, limits.historyLength) === sitting.length;
  const kept = fits
    ? sitting.length
    : Math.max(
        1,
        Math.min(
          limits.historyRuns / 2,
          countFitting(sitting, limits.historyLength / 2),
        ),
      );

  return runs.slice(0, kept);
}

export function toMessages(runs: readonly RunRow[]): ModelMessage[] {
  return runs.toReversed().flatMap(({ input, output }) => [
    { role: "user" as const, content: input },
    { role: "assistant" as const, content: output },
  ]);
}

export function describeRecommendations({
  recommendations,
}: Pick<RunRow, "recommendations">) {
  return recommendations.map(({ filter, selection }) => ({
    filter,
    outcome: selection.outcome,
    books:
      selection.outcome === "empty"
        ? []
        : selection.items.map(({ work: { id, title, authors } }) => ({
            id,
            title,
            authors,
          })),
  }));
}

export function describeProposals({ actions, state: runState }: RunRow) {
  return actions.map((action) => {
    const { state, summary } = toProposal(action, runState);

    return { outcome: state, change: summary };
  });
}
