import { ConflictError } from "./errors";

export function nextRevision(current: number, expected: number) {
  if (current !== expected) {
    throw new ConflictError();
  }

  return current + 1;
}
