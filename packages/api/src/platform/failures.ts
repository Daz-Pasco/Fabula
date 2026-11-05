import {
  ConflictError,
  databaseFailureKind,
  describeFailure,
} from "@fabula/db/errors";
import { ORPCError, os } from "@orpc/server";

export class NotFoundError extends Error {
  override name = "NotFoundError";
}

export class TooManyRequestsError extends Error {
  override name = "TooManyRequestsError";
}

export class UnavailableError extends Error {
  override name = "UnavailableError";
}

const codes = [
  [ConflictError, "CONFLICT"],
  [NotFoundError, "NOT_FOUND"],
  [TooManyRequestsError, "TOO_MANY_REQUESTS"],
  [UnavailableError, "SERVICE_UNAVAILABLE"],
] as const;

export function failureCode(error: unknown) {
  return codes.find(([kind]) => error instanceof kind)?.[1];
}

export const translateFailures = os.middleware(async ({ next, path }) => {
  try {
    return await next();
  } catch (error) {
    const code = failureCode(error);

    if (code) throw new ORPCError(code);

    const isRefusal =
      error instanceof ORPCError && error.code !== "INTERNAL_SERVER_ERROR";

    if (!isRefusal) {
      console.error(`rpc.${path.join(".")}`, describeFailure(error));
    }
    if (error instanceof ORPCError) throw error;

    throw new ORPCError(
      databaseFailureKind(error)
        ? "SERVICE_UNAVAILABLE"
        : "INTERNAL_SERVER_ERROR",
    );
  }
});

function hasNul(value: unknown): boolean {
  if (typeof value === "string") return value.includes("\0");

  return (
    typeof value === "object" &&
    value !== null &&
    Object.values(value).some(hasNul)
  );
}

export const refuseNul = os.middleware(({ next }, input: unknown) => {
  if (hasNul(input)) throw new ORPCError("BAD_REQUEST");

  return next();
});
