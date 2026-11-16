import { SESSION_MISMATCH } from "@fabula/contracts/identity/session-check";
import { maxUploadBytes } from "@fabula/contracts/reader/documents";
import { originalsFolder } from "@fabula/env/reader";
import { TmpFileUploadHandlerPlugin } from "@orpc/node";
import { RateLimitHandlerPlugin } from "@orpc/ratelimit";
import { COMMON_ERROR_STATUSES } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import {
  RequestLimitHandlerPlugin,
  ResponseCompressionHandlerPlugin,
} from "@orpc/server/plugins";
import { createOriginalsFolder } from "../modules/reader";
import { requireSession } from "../platform/actor";
import { createHttpContext, type RequestContext } from "../platform/context";
import { isSameOrigin } from "../platform/origin";
import { privateResponse } from "../platform/private-response";
import { appRouter } from "../router";

const requestLimit = 128 * 1024;
const errorStatuses = {
  ...COMMON_ERROR_STATUSES,
  [SESSION_MISMATCH]: 409,
  TEXT_VERSION_CHANGED: 409,
  DOCUMENT_LIMIT_REACHED: 409,
};

const rpcHandler = new RPCHandler(appRouter, {
  allowMethods: ["POST"],
  errorStatuses,
  plugins: [
    new RequestLimitHandlerPlugin({ maxBodySize: requestLimit }),
    new RateLimitHandlerPlugin(),
    new ResponseCompressionHandlerPlugin(),
  ],
});

const createUploadHandler = () =>
  new RPCHandler(
    { reader: { documents: { upload: appRouter.reader.documents.upload } } },
    {
      allowMethods: ["POST"],
      errorStatuses,
      plugins: [
        new TmpFileUploadHandlerPlugin<RequestContext>({
          tmpDir: originalsFolder(),
          async maxBodySize({ context }) {
            await requireSession(context);
            await createOriginalsFolder();
            return {
              memory: requestLimit,
              file: maxUploadBytes,
              stream: requestLimit,
            };
          },
        }),
        new RateLimitHandlerPlugin(),
      ],
    },
  );

let uploadHandler: ReturnType<typeof createUploadHandler> | undefined;

function getUploadHandler() {
  uploadHandler ??= createUploadHandler();
  return uploadHandler;
}

async function dispatch(request: Request) {
  if (request.method !== "POST") {
    return new Response(null, { status: 405, headers: { Allow: "POST" } });
  }

  if (!isSameOrigin(request)) {
    return new Response(null, { status: 403 });
  }

  const handler =
    new URL(request.url).pathname === "/api/rpc/reader/documents/upload"
      ? getUploadHandler()
      : rpcHandler;
  const { response } = await handler.handle(request, {
    prefix: "/api/rpc",
    context: createHttpContext(request),
  });

  return response ?? new Response(null, { status: 404 });
}

export async function handleRpc(request: Request) {
  return privateResponse(await dispatch(request));
}
