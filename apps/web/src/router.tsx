import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { Failure } from "./app/route-states";
import { type AppOrpc, createAppOrpc } from "./app/rpc";
import { sessionQuery } from "./app/session";
import type { ExploreSearch } from "./features/catalog/explore-search";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        networkMode: "always",
        refetchOnReconnect: true,
      },
      mutations: { networkMode: "always" },
    },
  });
  const orpc: AppOrpc = createAppOrpc(
    () => queryClient.getQueryData(sessionQuery(orpc).queryKey)?.id,
  );
  const router = createRouter({
    routeTree,
    context: { queryClient, orpc },
    defaultPreload: "intent",
    defaultPreloadDelay: 60,
    defaultPreloadStaleTime: 0,
    defaultPendingMinMs: 0,
    defaultErrorComponent: Failure,
    scrollRestoration: ({ location }) =>
      !location.pathname.startsWith("/read/"),
    defaultViewTransition: {
      types: ({ pathChanged }) => (pathChanged ? ["page"] : false),
    },
  });

  setupRouterSsrQueryIntegration({ router, queryClient });

  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }

  interface HistoryState {
    explore?: ExploreSearch;
  }
}
