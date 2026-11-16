import { createServerRpcClient } from "@fabula/api/router";
import type { AppContract } from "@fabula/contracts";
import { SESSION_HEADER } from "@fabula/contracts/identity/session-check";
import { createORPCClient, ORPCError, onError } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { RouterContractClient } from "@orpc/contract";
import { createRouterUtils } from "@orpc/tanstack-query";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { recoverSession } from "./session-recovery";

type ReadSessionId = () => string | undefined;

interface CallContext {
  keepalive?: boolean;
}

type AppClient = RouterContractClient<AppContract, CallContext>;

const createClient = createIsomorphicFn()
  .server(
    (_readSessionId: ReadSessionId): AppClient =>
      createServerRpcClient(getRequest),
  )
  .client(
    (readSessionId: ReadSessionId): AppClient =>
      createORPCClient(
        new RPCLink<CallContext>({
          origin: () => window.location.origin,
          url: "/api/rpc",
          fetch: (url, init, { context: { keepalive } }) =>
            fetch(url, { ...init, keepalive }),
          headers: () => ({ [SESSION_HEADER]: readSessionId() }),
          interceptors: [
            onError((error) => {
              if (error instanceof ORPCError) recoverSession(error.code);
            }),
          ],
        }),
      ),
  );

export function createAppOrpc(readSessionId: ReadSessionId) {
  return createRouterUtils(createClient(readSessionId));
}

export type AppOrpc = ReturnType<typeof createAppOrpc>;
