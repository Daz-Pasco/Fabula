import {
  confirm,
  emptyQueue,
  moveTo,
  sendNext,
  unsavedPlace,
} from "../src/features/reader/position/position-queue";

let queue = emptyQueue(null);
let last = 0;
let saved = 0;
let revision = 0;
let awaitingReply = false;

export function turn(offset: 1 | 2) {
  last = offset;
  queue = moveTo(queue, { section: 0, offset });
}

export function send() {
  if (revision >= 3 && !awaitingReply) return;
  queue = sendNext(
    queue,
    revision === 0 ? "a" : revision === 1 ? "b" : revision === 2 ? "c" : "d",
  );
}

export function commit() {
  if (awaitingReply || !queue.pending) return;
  saved = queue.pending.at.offset;
  revision += 1;
  awaitingReply = true;
}

export function reply() {
  if (!awaitingReply) return;
  queue = confirm(queue, revision);
  awaitingReply = false;
}

export const theLastTurnSurvives = () =>
  (unsavedPlace(queue)?.offset ?? saved) === last;

export const onlyTheReplyAdvancesThePage = () =>
  (queue.revision ?? 0) === (awaitingReply ? revision - 1 : revision);

export const retryNamesTheOriginalWrite = () =>
  !awaitingReply ||
  (queue.pending?.operationId ===
    (revision === 1 ? "a" : revision === 2 ? "b" : "c") &&
    queue.pending.expectedRevision === (revision === 1 ? null : revision - 1) &&
    queue.pending.at.offset === saved);
