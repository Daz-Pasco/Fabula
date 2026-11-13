import type { PositionUpdate } from "@fabula/contracts/reader";
import type { Position } from "@fabula/contracts/reader/reading";
import { comparePoints, type TextPoint } from "@fabula/contracts/reader/text";
import { focusManager, onlineManager } from "@tanstack/react-query";
import { hasCode } from "../../../shared/rpc-error";
import {
  haveSamePlaces,
  type PlacesVersion,
  type PositionJournal,
  type UnsentPlaces,
} from "./position-journal";
import {
  confirm,
  emptyQueue,
  moveTo,
  type PositionQueue,
  sendNext,
  unsavedPlace,
} from "./position-queue";

const sendDelay = 3_000;
const retryDelay = 10_000;

const refusals = ["TEXT_VERSION_CHANGED", "NOT_FOUND", "CONFLICT"];

const isRefusal = (error: unknown) =>
  refusals.some((code) => hasCode(error, code));

export function createPositionSync({
  queue: opened,
  version: openedVersion,
  sentIn: openedSentIn,
  outdated: openedOutdated,
  place,
  movedAt: openedMovedAt,
  saved,
  journal,
  save,
  read,
  renew,
  onSaved,
  onConflict,
  onLost,
}: {
  queue: PositionQueue;
  version: PlacesVersion;
  sentIn: PlacesVersion;
  outdated: UnsentPlaces | undefined;
  place: TextPoint;
  movedAt: number;
  saved: Position | null;
  journal: PositionJournal;
  save: (update: PositionUpdate, digest: string) => Promise<Position>;
  read: () => Promise<Position | null>;
  renew: (section: number) => Promise<PlacesVersion>;
  onSaved: () => void;
  onConflict: (elsewhere: Position) => void;
  onLost: () => void;
}) {
  let queue = opened;
  let version = openedVersion;
  let sentIn = openedSentIn;
  let outdated = openedOutdated;
  let last = place;
  let movedAt = openedMovedAt;
  let conflict: Position | null = null;
  let leftBehind: PositionQueue | null = null;
  let isSending = false;
  let isStopped = false;
  let isSuspended = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function keep(next: PositionQueue) {
    if (next === queue) return;

    queue = next;
    writeCopy();
  }

  function writeCopy() {
    journal.write(queue, queue.pending ? sentIn : version, movedAt);
  }

  function isTakenOver() {
    return unsavedPlace(queue) !== undefined && !journal.isHeld();
  }

  function choose(next: PositionQueue) {
    const left = isTakenOver() ? { version, queue, movedAt } : null;

    movedAt = journal.timeMove(movedAt);
    keep(next);
    if (left) journal.takeBack(left);
    return left?.queue;
  }

  function startAgain(revision: number | null) {
    keep(moveTo(emptyQueue(revision), last));
  }

  function sendAfter(delay: number) {
    clearTimeout(timer);
    timer = setTimeout(send, delay);
  }

  function sendSoon() {
    if (isStopped || !focusManager.isFocused()) void send();
    else sendAfter(sendDelay);
  }

  async function send() {
    clearTimeout(timer);

    if (isSending || conflict || isSuspended || !onlineManager.isOnline()) {
      return;
    }

    if (outdated) {
      if (isStopped) return;

      isSending = true;

      const isSettled = await settle(outdated);

      isSending = false;

      if (!isSettled) {
        if (!isStopped) sendAfter(retryDelay);
        return;
      }
    }

    if (isTakenOver()) return;
    if (!queue.pending) sentIn = version;
    keep(sendNext(queue, crypto.randomUUID()));

    if (!queue.pending) return;

    isSending = true;

    const revision = await sendPending(queue.pending);

    isSending = false;

    if (revision !== null) {
      finish(revision);
      onSaved();
    }
  }

  async function sendPending(update: PositionUpdate) {
    try {
      return (await save(update, sentIn.digest)).revision;
    } catch (error) {
      if (!isStopped && !isTakenOver()) await recover(error);
      return null;
    }
  }

  async function settle({
    version: old,
    queue: { pending, waiting },
  }: UnsentPlaces) {
    let isLost = waiting !== null;

    if (pending) {
      try {
        await save(pending, old.digest);
      } catch (error) {
        if (!isRefusal(error)) return false;

        isLost = true;
      }
    }

    if (isStopped) return false;

    outdated = undefined;
    journal.forgetOtherWords(version);
    if (isLost) onLost();

    return true;
  }

  function finish(revision: number) {
    if (isTakenOver()) return;
    if (queue.pending !== leftBehind?.pending) leftBehind = null;

    keep(confirm(queue, revision));

    if (!isStopped && saved && saved.revision > revision) compare(saved);
    else if (queue.waiting) sendSoon();
  }

  function compare(elsewhere: Position) {
    const left = leftBehind && unsavedPlace(leftBehind);

    leftBehind = null;

    if (comparePoints(elsewhere.at, last) === 0) {
      keep(emptyQueue(elsewhere.revision));
    } else if (
      left &&
      comparePoints(elsewhere.at, left) === 0 &&
      elsewhere.revision === (queue.revision ?? 0) + 1
    ) {
      startAgain(elsewhere.revision);
      sendSoon();
    } else {
      conflict = elsewhere;
      onConflict(elsewhere);
    }
  }

  async function recover(error: unknown) {
    if (hasCode(error, "TEXT_VERSION_CHANGED") || hasCode(error, "NOT_FOUND")) {
      await openNewVersion(sentIn);
      return;
    }

    if (!hasCode(error, "CONFLICT")) {
      sendAfter(retryDelay);
      return;
    }

    try {
      const elsewhere = await read();

      if (isStopped || isTakenOver()) return;

      if (elsewhere) {
        compare(elsewhere);
      } else {
        startAgain(null);
        sendAfter(sendDelay);
      }
    } catch {
      if (!isStopped) sendAfter(retryDelay);
    }
  }

  async function openNewVersion(refused: PlacesVersion) {
    keep(moveTo(emptyQueue(queue.revision), last));

    if (refused.digest !== version.digest) {
      sendAfter(0);
      return;
    }

    try {
      const next = await renew(last.section);

      if (next.digest === refused.digest) {
        keep(emptyQueue(queue.revision));
      } else {
        follow(next);
        if (isStopped) sendAfter(0);
      }
    } catch (error) {
      if (hasCode(error, "NOT_FOUND")) isSuspended = true;
      else if (!isStopped) sendAfter(retryDelay);
    }
  }

  function follow(next: PlacesVersion) {
    if (next.digest === version.digest) return;

    if (haveSamePlaces(next, version)) {
      version = next;
      isSuspended = false;
      if (!isStopped) sendAfter(sendDelay);
    } else {
      isSuspended = true;
    }
  }

  return {
    follow,
    start() {
      const following = [
        journal.follow(),
        focusManager.subscribe((isVisible) => {
          if (!isVisible) void send();
        }),
        onlineManager.subscribe((isOnline) => {
          if (isOnline) void send();
        }),
      ];

      isStopped = false;

      writeCopy();
      journal.takeOver(version);

      if (outdated || unsavedPlace(queue)) {
        void send();
      }
      if (!unsavedPlace(queue) && queue.revision === null) {
        keep(moveTo(queue, place));
        sendAfter(sendDelay);
      }

      return () => {
        for (const stop of following) stop();

        isStopped = true;
        void send();
      };
    },
    move(next: TextPoint) {
      if (comparePoints(next, last) === 0) return;

      last = next;
      const left = choose(moveTo(queue, next));
      if (left) leftBehind = left;
      sendSoon();
    },
    accept(elsewhere: Position) {
      conflict = null;
      leftBehind = null;
      last = elsewhere.at;
      choose(emptyQueue(elsewhere.revision));
    },
    refuse(elsewhere: Position) {
      conflict = null;
      leftBehind = null;
      choose(moveTo(emptyQueue(elsewhere.revision), last));
      void send();
    },
  };
}
