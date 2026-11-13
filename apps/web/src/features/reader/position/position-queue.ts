import { positionUpdateSchema } from "@fabula/contracts/reader";
import { type TextPoint, textPointSchema } from "@fabula/contracts/reader/text";
import { z } from "zod";

const pending = positionUpdateSchema.nullable();

export const positionQueueSchema = z.object({
  revision: positionUpdateSchema.shape.expectedRevision,
  pending,
  waiting: textPointSchema.nullable(),
});

export type PositionQueue = z.infer<typeof positionQueueSchema>;

export function emptyQueue(revision: number | null): PositionQueue {
  return { revision, pending: null, waiting: null };
}

export function unsavedPlace({ pending, waiting }: PositionQueue) {
  return waiting ?? pending?.at;
}

export function moveTo(queue: PositionQueue, place: TextPoint): PositionQueue {
  return { ...queue, waiting: place };
}

export function sendNext(
  queue: PositionQueue,
  operationId: string,
): PositionQueue {
  const { revision, pending, waiting } = queue;

  return pending || !waiting
    ? queue
    : {
        revision,
        pending: { operationId, expectedRevision: revision, at: waiting },
        waiting: null,
      };
}

export function confirm(
  { waiting }: PositionQueue,
  revision: number,
): PositionQueue {
  return { revision, pending: null, waiting };
}
