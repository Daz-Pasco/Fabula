import { type QueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";
import { hasCode } from "../shared/rpc-error";
import { useApp } from "./context";
import type { AppOrpc } from "./rpc";

export function sessionQuery(orpc: AppOrpc) {
  return orpc.identity.me.queryOptions({ refetchOnWindowFocus: "always" });
}

export async function loadSession({
  orpc,
  queryClient,
}: {
  orpc: AppOrpc;
  queryClient: QueryClient;
}) {
  try {
    return await queryClient.query({
      ...sessionQuery(orpc),
      staleTime: "static",
    });
  } catch (error) {
    if (hasCode(error, "UNAUTHORIZED")) return null;

    throw error;
  }
}

export async function requireSession(
  context: Parameters<typeof loadSession>[0],
  { href }: { href: string },
) {
  if (!(await loadSession(context))) {
    throw redirect({ to: "/login", search: { redirect: href } });
  }
}

export function useSession() {
  const { orpc } = useApp();

  return useSuspenseQuery(sessionQuery(orpc)).data;
}
