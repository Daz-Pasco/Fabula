import { neverSaved } from "@fabula/contracts/preferences";
import type { QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";
import type { AppOrpc } from "./rpc";
import { requireSession } from "./session";

export async function requireReader(
  context: { orpc: AppOrpc; queryClient: QueryClient },
  location: { href: string },
) {
  await requireSession(context, location);

  const preferences = await context.queryClient.query(
    context.orpc.preferences.get.queryOptions({ staleTime: "static" }),
  );

  if (neverSaved(preferences)) {
    throw redirect({ to: "/onboarding", search: { redirect: location.href } });
  }
}
