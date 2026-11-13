import type { Position } from "@fabula/contracts/reader/reading";
import type { Transaction } from "@fabula/db/connection";
import { openText } from "./open-text";
import { type PositionRow, selectPosition } from "./queries/positions";

export function toPosition({
  section,
  offset,
  progress,
  revision,
  savedAt,
}: PositionRow): Position {
  return {
    at: { section, offset },
    progress,
    revision,
    savedAt: savedAt.toISOString(),
  };
}

export async function readPosition(
  transaction: Transaction,
  userId: string,
  textId: string,
) {
  const text = await openText(transaction, userId, textId);
  const row = await selectPosition(transaction, userId, text.id);

  return row ? toPosition(row) : null;
}
