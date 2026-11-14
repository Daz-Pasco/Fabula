import type { RunFailureCode } from "@fabula/contracts/assistant";
import { describeFailure } from "@fabula/db/errors";

export class RunFailure extends Error {
  override name = "RunFailure";

  constructor(readonly code: RunFailureCode) {
    super(code);
  }
}

export function toFailureCode(error: unknown): RunFailureCode {
  if (error instanceof RunFailure) return error.code;

  console.error("assistant.run", describeFailure(error));

  return "unavailable";
}
