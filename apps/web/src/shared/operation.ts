import { hashKey } from "@tanstack/react-query";

export interface Operation<Change> {
  operationId: string;
  change: Change;
}

export function nextOperation<Change>(
  change: Change,
  failed: Operation<Change> | undefined,
  isSame: (a: Change, b: Change) => boolean = haveSameValues,
): Operation<Change> {
  const operationId =
    failed && isSame(failed.change, change)
      ? failed.operationId
      : crypto.randomUUID();
  return { operationId, change };
}

function haveSameValues(a: unknown, b: unknown) {
  return hashKey([a]) === hashKey([b]);
}

export class StartOver<Change> extends Error {
  override name = "StartOver";

  constructor(readonly change: Change) {
    super();
  }
}
