import type { AppContract } from "@fabula/contracts";
import { ColorSchemeProvider } from "@fabula/ui/components/color-scheme";
import { Toaster } from "@fabula/ui/primitives/toaster";
import { type ClientLink, createORPCClient } from "@orpc/client";
import type { RouterContractClient } from "@orpc/contract";
import { createRouterUtils } from "@orpc/tanstack-query";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  type AnyRoute,
  createMemoryHistory,
  createRootRouteWithContext,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { act, render } from "@testing-library/react";
import type { AppOrpc } from "../src/app/rpc";

type AppClient = RouterContractClient<AppContract>;

const pages = { "/reader": "The reader", "/works/$workId": "The book" };

function createFakeOrpc(client: object): AppOrpc {
  const link: ClientLink<object> = {
    call: async (path, input, options) => {
      const procedure = path.reduce<unknown>(
        (part, key) => Object(part)[key],
        client,
      );
      if (typeof procedure !== "function") {
        throw new Error(`The test has no ${path.join(".")}`);
      }

      return procedure(input, options);
    },
  };

  return createRouterUtils(createORPCClient<AppClient>(link));
}

interface Page {
  client: object;
  path: string;
  url: string;
  page: AnyRoute;
}

export async function renderPage({ client, path, url, page }: Page) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: false } },
  });
  const orpc = createFakeOrpc(client);
  const rootRoute = createRootRouteWithContext<{
    queryClient: QueryClient;
    orpc: AppOrpc;
  }>()({
    component: () => (
      <QueryClientProvider client={queryClient}>
        <ColorSchemeProvider cookies={null}>
          <Outlet />
          <Toaster />
        </ColorSchemeProvider>
      </QueryClientProvider>
    ),
  });
  const getParentRoute = () => rootRoute;
  Object.assign(page.options, { id: path, path, getParentRoute });
  const others = Object.entries(pages).map(([other, name]) =>
    createRoute({
      getParentRoute,
      path: other,
      component: () => <p>{name}</p>,
    }),
  );
  const router = createRouter({
    routeTree: rootRoute.addChildren([page, ...others]),
    history: createMemoryHistory({ initialEntries: [url] }),
    context: { queryClient, orpc },
  });

  await router.load();
  await act(async () => {
    render(<RouterProvider router={router} />);
  });
}
