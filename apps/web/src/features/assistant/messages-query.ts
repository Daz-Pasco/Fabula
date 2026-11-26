import type {
  AssistantRun,
  ChatClearing,
  ChatPage,
  Proposal,
} from "@fabula/contracts/assistant";
import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { AppOrpc } from "../../app/rpc";
import { hasCode } from "../../shared/rpc-error";

type Pages = InfiniteData<ChatPage, string | null>;

export function messagesQuery(orpc: AppOrpc) {
  return orpc.assistant.messages.infiniteOptions({
    input: (before: string | null) => ({ before }),
    initialPageParam: null,
    getNextPageParam: (page) => page.earlier,
  });
}

export function retryUnlessMissing(failures: number, error: Error) {
  return failures < 3 && !hasCode(error, "NOT_FOUND");
}

export function readPages({ pages }: Pages) {
  return {
    runs: pages.toReversed().flatMap(({ runs }) => runs),
    fitsOnFirstPage: pages[0]?.earlier === null,
  };
}

const noMessages: Pages = {
  pages: [{ runs: [], earlier: null }],
  pageParams: [null],
};

export function isWhole(data: Pages | undefined) {
  return data?.pages.at(-1)?.earlier === null;
}

function withoutCleared(
  data: Pages | undefined,
  isMissing: (run: AssistantRun) => boolean,
): Pages | undefined {
  const index = data?.pages.findIndex(({ runs }) => runs.some(isMissing)) ?? -1;
  const page = data?.pages[index];
  if (!data || !page) return data;

  const runs = page.runs.slice(page.runs.findLastIndex(isMissing) + 1);

  return {
    pages: [...data.pages.slice(0, index), { runs, earlier: null }],
    pageParams: data.pageParams.slice(0, index + 1),
  };
}

export function afterClearing(
  data: Pages | undefined,
  { through, inFlight }: ChatClearing,
): Pages | undefined {
  const left = withoutCleared(data, ({ id }) => through.includes(id));

  return (
    left && {
      ...left,
      pages: left.pages.map((page) => ({
        ...page,
        runs: page.runs.filter(({ id }) => id !== inFlight),
      })),
    }
  );
}

export function updateMessages(
  queryClient: QueryClient,
  orpc: AppOrpc,
  update: (data: Pages | undefined) => Pages | undefined,
) {
  const { queryKey } = messagesQuery(orpc);

  queryClient.setQueryData(queryKey, update, { updatedAt: 0 });
}

export async function forgetCleared(
  queryClient: QueryClient,
  orpc: AppOrpc,
  isMissing: (run: AssistantRun) => boolean,
) {
  const { queryKey } = messagesQuery(orpc);

  await queryClient.cancelQueries({ queryKey });
  updateMessages(queryClient, orpc, (data) => withoutCleared(data, isMissing));
  void queryClient.invalidateQueries({ queryKey });
}

export function withRun(
  { pages: [latest, ...before], pageParams }: Pages = noMessages,
  run: AssistantRun,
): Pages {
  const others = latest?.runs.filter(({ id }) => id !== run.id) ?? [];

  return {
    pages: [
      { earlier: latest?.earlier ?? null, runs: [...others, run] },
      ...before,
    ],
    pageParams,
  };
}

export function withUpdatedRun(
  data: Pages | undefined,
  updated: AssistantRun,
): Pages | undefined {
  return (
    data && {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        runs: page.runs.map((run) => (run.id === updated.id ? updated : run)),
      })),
    }
  );
}

export function hasRun(data: Pages | undefined, runId: string) {
  return data?.pages.some(({ runs }) => runs.some(({ id }) => id === runId));
}

export function findProposal(data: Pages | undefined, proposalId: string) {
  return data?.pages
    .flatMap(({ runs }) => runs.flatMap(({ proposals }) => proposals))
    .find(({ id }) => id === proposalId);
}

export function withProposal(
  data: Pages | undefined,
  decided: Proposal,
): Pages | undefined {
  return (
    data && {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        runs: page.runs.map((run) => ({
          ...run,
          proposals: run.proposals.map((proposal) =>
            proposal.id === decided.id ? decided : proposal,
          ),
        })),
      })),
    }
  );
}
