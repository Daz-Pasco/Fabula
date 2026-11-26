import type { AssistantRun } from "@fabula/contracts/assistant";

export type Trouble = { text: string } & (
  | { sentId: string }
  | { stoppedId: string }
  | { proposalId: string }
);

interface Saved {
  runs: readonly AssistantRun[];
  activeId: string | undefined;
  hasEarlier: boolean;
}

export function isConfirmed(
  trouble: Trouble,
  { runs, activeId, hasEarlier }: Saved,
) {
  if ("sentId" in trouble) return runs.some(({ id }) => id === trouble.sentId);
  if ("stoppedId" in trouble) return activeId !== trouble.stoppedId;

  const proposal = runs
    .flatMap(({ proposals }) => proposals)
    .find(({ id }) => id === trouble.proposalId);

  return proposal ? proposal.state !== "proposed" : !hasEarlier;
}
