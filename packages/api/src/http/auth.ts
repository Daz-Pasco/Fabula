import { getAuth } from "@fabula/auth";
import { databaseFailureKind, describeFailure } from "@fabula/db/errors";
import { privateResponse } from "../platform/private-response";

const allowedPaths = new Set([
  "/api/auth/sign-in/social",
  "/api/auth/callback/google",
  "/api/auth/sign-out",
  "/api/auth/delete-user",
]);

const maxBodySize = 16 * 1024;

async function readWithinLimit(request: Request) {
  if (!request.body) return request;

  const chunks: Uint8Array[] = [];
  let size = 0;

  for await (const chunk of request.body) {
    size += chunk.byteLength;

    if (size > maxBodySize) return null;

    chunks.push(chunk);
  }

  return new Request(request.url, {
    method: request.method,
    headers: request.headers,
    body: Buffer.concat(chunks),
  });
}

async function dispatch(request: Request) {
  if (!allowedPaths.has(new URL(request.url).pathname)) {
    return new Response(null, { status: 404 });
  }

  try {
    const bounded = await readWithinLimit(request);

    return bounded
      ? await getAuth().handler(bounded)
      : new Response(null, { status: 413 });
  } catch (error) {
    console.error("auth", describeFailure(error));
    return new Response(null, {
      status: databaseFailureKind(error) ? 503 : 500,
    });
  }
}

export async function handleAuth(request: Request) {
  return privateResponse(await dispatch(request));
}
