import { readSession } from "@fabula/auth/session";
import type { Session } from "@fabula/contracts/identity";
import { SESSION_MISMATCH } from "@fabula/contracts/identity/session-check";
import { describeFailure } from "@fabula/db/errors";
import { ORPCError, os } from "@orpc/server";
import type { RequestContext } from "./context";

const sessions = new WeakMap<Request, Promise<Session | null>>();

function readRequestSession(request: Request) {
  let session = sessions.get(request);

  if (!session) {
    session = readSession(request.headers).catch((error: unknown) => {
      console.error("session.read", describeFailure(error));
      throw new ORPCError("SERVICE_UNAVAILABLE");
    });
    sessions.set(request, session);
  }

  return session;
}

export async function requireSession(context: RequestContext) {
  const session = await readRequestSession(context.request);

  if (!session) {
    throw new ORPCError("UNAUTHORIZED");
  }

  if (
    context.expectedSessionId !== undefined &&
    context.expectedSessionId !== session.id
  ) {
    throw new ORPCError(SESSION_MISMATCH);
  }

  return session;
}

export const requireActor = os
  .$context<RequestContext>()
  .middleware(async ({ context, next }) => {
    const session = await requireSession(context);
    return next({ context: { session, actor: { id: session.user.id } } });
  });
