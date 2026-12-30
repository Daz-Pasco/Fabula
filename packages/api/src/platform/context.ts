import { SESSION_HEADER } from "@fabula/contracts/identity/session-check";

export interface RequestContext {
  request: Request;
  expectedSessionId?: string | null;
}

export function createHttpContext(request: Request): RequestContext {
  return { request, expectedSessionId: request.headers.get(SESSION_HEADER) };
}
