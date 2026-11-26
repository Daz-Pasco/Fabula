import type {
  AssistantRun,
  ProposalDecision,
} from "@fabula/contracts/assistant";
import { useMutation } from "@tanstack/react-query";
import { useApp } from "../../app/context";
import { hasCode } from "../../shared/rpc-error";
import {
  findProposal,
  forgetCleared,
  isWhole,
  messagesQuery,
  updateMessages,
  withProposal,
} from "./messages-query";
import {
  readEverythingAgain,
  useProposalEffects,
} from "./use-proposal-effects";
import { runOutcomeKey } from "./use-run-outcome";

export function useDecision(
  runs: readonly AssistantRun[] | undefined,
  hasEarlier: boolean,
) {
  const { orpc, queryClient } = useApp();
  const { queryKey } = messagesQuery(orpc);
  const refresh = useProposalEffects(runs, hasEarlier);

  async function reconcile(error: Error, proposalId: string) {
    if (hasCode(error, "NOT_FOUND")) {
      await forgetCleared(queryClient, orpc, ({ proposals }) =>
        proposals.some(({ id }) => id === proposalId),
      );
    } else await queryClient.invalidateQueries({ queryKey });

    const data = queryClient.getQueryData(queryKey);
    const proposal = findProposal(data, proposalId);
    if (proposal && proposal.state !== "proposed") refresh([proposal]);
    else if (proposal || !isWhole(data)) {
      readEverythingAgain(queryClient, orpc);
    }
  }

  return useMutation({
    mutationFn: (decision: ProposalDecision) =>
      orpc.assistant.decide.call(decision),
    onSuccess: async (proposal) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey }),
        queryClient.cancelQueries({ queryKey: [runOutcomeKey] }),
      ]);
      updateMessages(queryClient, orpc, (data) => withProposal(data, proposal));
      void queryClient.invalidateQueries({ queryKey });
      refresh([proposal]);
    },
    onError: (error, { proposalId }) => void reconcile(error, proposalId),
  });
}
