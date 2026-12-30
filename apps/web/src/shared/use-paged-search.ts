import { useOptimistic, useTransition } from "react";

type ChangeKind = "next" | "previous" | "results" | "layout";

type Navigate<Search> = (to: {
  search: Search;
  viewTransition: { types: ChangeKind[] };
}) => Promise<void>;

function pageChange(from: { page: number }, to: { page: number }): ChangeKind {
  if (to.page === from.page) return "results";

  return to.page > from.page ? "next" : "previous";
}

export function usePagedSearch<Search extends { page: number }>(
  search: Search,
  navigate: Navigate<Search>,
) {
  const [chosen, setChosen] = useOptimistic(search);
  const [isPending, startTransition] = useTransition();

  function goTo(next: Search, kind: ChangeKind) {
    startTransition(async () => {
      setChosen(() => next);
      await navigate({
        search: next,
        viewTransition: { types: [kind] },
      });
    });
  }

  function change(patch: Partial<Search>) {
    const next = { ...chosen, page: 1, ...patch };

    goTo(next, pageChange(chosen, next));
  }

  return {
    chosen,
    isPending,
    change,
    rearrange: (patch: Partial<Search>) =>
      goTo({ ...chosen, ...patch }, "layout"),
  };
}
