import type { PositionUpdate, TextVersion } from "@fabula/contracts/reader";
import { hasPoint, progressOf } from "@fabula/contracts/reader/outline";
import type { Transaction } from "@fabula/db/connection";
import { ConflictError } from "@fabula/db/errors";
import { nextRevision } from "@fabula/db/revision";
import { NotFoundError } from "../../platform/failures";
import { holdText } from "./open-text";
import { toPosition } from "./position";
import {
  insertPosition,
  lockPosition,
  writePosition,
} from "./queries/positions";

export async function savePosition(
  transaction: Transaction,
  userId: string,
  { textId, digest, at, expectedRevision }: PositionUpdate & TextVersion,
) {
  const { outline } = await holdText(transaction, userId, textId, digest);

  if (!hasPoint(outline, at)) throw new NotFoundError();

  const place = { ...at, progress: progressOf(outline, at) };

  if (expectedRevision === null) {
    const first = await insertPosition(transaction, {
      userId,
      textId,
      ...place,
    });

    if (!first) throw new ConflictError();

    return toPosition(first);
  }

  const current = await lockPosition(transaction, userId, textId);

  if (!current) throw new ConflictError();

  return toPosition(
    await writePosition(transaction, userId, textId, {
      ...place,
      revision: nextRevision(current.revision, expectedRevision),
    }),
  );
}
