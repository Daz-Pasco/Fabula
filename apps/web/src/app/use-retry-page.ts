import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";

export function useRetryPage(reset: () => void) {
  const router = useRouter();
  const queries = useQueryErrorResetBoundary();

  return () => {
    queries.reset();
    reset();
    void router.invalidate();
  };
}
