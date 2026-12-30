export class ConflictError extends Error {
  override name = "ConflictError";
}

const connectionFailures = new Set([
  "25P03",
  "57P01",
  "57P02",
  "57P03",
  "EAI_AGAIN",
  "ECONNABORTED",
  "ECONNREFUSED",
  "ECONNRESET",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "ENOTFOUND",
  "EPIPE",
  "ETIMEDOUT",
]);

const connectionTimeouts = new Set([
  "timeout exceeded when trying to connect",
  "Connection terminated due to connection timeout",
]);

const lostConnections = new Set([
  "Connection terminated",
  "Connection terminated unexpectedly",
  "Client has encountered a connection error and is not queryable",
]);

export function databaseFailureKind(error: unknown) {
  let current = error;

  while (current instanceof Error) {
    const code = "code" in current ? String(current.code) : "";

    if (code === "57014") return "statement_timeout";
    if (code === "55P03") return "lock_timeout";
    if (connectionTimeouts.has(current.message)) return "connection_timeout";
    if (
      code.startsWith("08") ||
      connectionFailures.has(code) ||
      lostConnections.has(current.message)
    ) {
      return "connection_unavailable";
    }

    current = current.cause;
  }
}

export function describeFailure(error: unknown) {
  const kind = databaseFailureKind(error);

  if (kind) return kind;
  if (!(error instanceof Error)) return "Unknown failure";

  const frames = (error.stack ?? "")
    .split("\n")
    .filter((line) => line.startsWith("    at "));

  const code = "code" in error ? ` ${String(error.code)}` : "";

  return [error.name + code, ...frames].join("\n");
}
