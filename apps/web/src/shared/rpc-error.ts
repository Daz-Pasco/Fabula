import { ORPCError } from "@orpc/client";

export function hasCode(error: unknown, code: string) {
  return error instanceof ORPCError && error.code === code;
}
