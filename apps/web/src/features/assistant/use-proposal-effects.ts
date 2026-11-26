import type { AssistantRun, Proposal } from "@fabula/contracts/assistant";
import type { QueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef } from "react";
import { useApp } from "../../app/context";
import type { AppOrpc } from "../../app/rpc";
import {
  readAgain,
  refreshAfterChange,
} from "../../shared/refresh-after-change";

function forgetOldRecommendations(queryClient: QueryClient, orpc: AppOrpc) {
  queryClient.removeQueries({
    queryKey: orpc.recommendations.key(),
    type: "inactive",
  });
}

export function readEverythingAgain(queryClient: QueryClient, orpc: AppOrpc) {
  void readAgain(queryClient, { affects: orpc.library.key() });
  void readAgain(queryClient, { affects: orpc.preferences.key() });
  forgetOldRecommendations(queryClient, orpc);
  void readAgain(queryClient, { affects: orpc.recommendations.key() });
}

function mayHaveChangedData({ state }: Proposal) {
  return state !== "proposed" && state !== "rejected" && state !== "expired";
}

function isOpen({ state, proposals }: AssistantRun) {
  return (
    state === "active" || proposals.some(({ state }) => state === "proposed")
  );
}

export function useProposalEffects(
  runs: readonly AssistantRun[] | undefined,
  hasEarlier: boolean,
) {
  const { orpc, queryClient } = useApp();
  const refreshed = useRef(new Set<string>());
  const known = useRef<readonly AssistantRun[]>([]);
  const firstLatestId = useRef<string | null>(undefined);

  function readAgainOnce(proposals: readonly Proposal[]) {
    const changed = proposals.filter(({ id }) => !refreshed.current.has(id));
    if (!changed.length) return;

    for (const { id } of changed) refreshed.current.add(id);

    const affected = new Set(
      changed.map(({ summary }) =>
        summary.kind === "preferences" ? orpc.preferences : orpc.library,
      ),
    );
    for (const data of affected) {
      void refreshAfterChange(queryClient, { affects: data.key() });
    }
    forgetOldRecommendations(queryClient, orpc);
    void refreshAfterChange(queryClient, {
      affects: orpc.recommendations.key(),
    });
  }

  function refresh(proposals: readonly Proposal[]) {
    readAgainOnce(proposals.filter(mayHaveChangedData));
  }

  const compare = useEffectEvent((current: readonly AssistantRun[]) => {
    if (firstLatestId.current === undefined) {
      firstLatestId.current = current.at(-1)?.id ?? null;
    }
    const firstLatest = current.findIndex(
      ({ id }) => id === firstLatestId.current,
    );
    const before = new Map(known.current.map((run) => [run.id, run]));
    const shown = new Set(current.map(({ id }) => id));
    const absent = known.current.filter(({ id }) => !shown.has(id));
    const cleared = hasEarlier ? [] : absent;
    known.current = (hasEarlier ? [...absent, ...current] : current).filter(
      isOpen,
    );

    const undecided = cleared
      .flatMap(({ proposals }) => proposals)
      .filter(({ state }) => state === "proposed");
    const decided = current
      .flatMap(({ id, proposals }, index) => {
        if (index > firstLatest) return proposals;

        const run = before.get(id);
        if (!run) return [];

        const old = new Set(
          run.proposals.filter(mayHaveChangedData).map(({ id }) => id),
        );
        return proposals.filter(({ id }) => !old.has(id));
      })
      .filter(mayHaveChangedData);

    if (cleared.some(({ state }) => state === "active")) {
      for (const { id } of decided) refreshed.current.add(id);
      readEverythingAgain(queryClient, orpc);
      return;
    }

    readAgainOnce([...undecided, ...decided]);
  });

  useEffect(() => {
    if (runs) compare(runs);
  }, [runs, hasEarlier]);

  return refresh;
}
