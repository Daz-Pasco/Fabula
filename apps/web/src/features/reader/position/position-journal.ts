import { comparePoints } from "@fabula/contracts/reader/text";
import { createLocalStorage } from "@fabula/ui/utils/local-storage";
import { z } from "zod";
import {
  type PositionQueue,
  positionQueueSchema,
  unsavedPlace,
} from "./position-queue";

const prefix = "fabula:positions";

const versionSchema = z.object({
  digest: z.string(),
  textDigest: z.string().optional(),
});

export type PlacesVersion = z.infer<typeof versionSchema>;

const copySchema = versionSchema.extend({
  sessionId: z.string(),
  textId: z.string(),
  writtenAt: z.number(),
  queue: positionQueueSchema,
});

export function haveSamePlaces(a: PlacesVersion, b: PlacesVersion) {
  return a.digest === b.digest || a.textDigest === b.textDigest;
}

const inMemory = new Map<string, string>();

function openCopy(key: string) {
  const stored = createLocalStorage(key);

  return {
    get: () => inMemory.get(key) ?? stored.get(),
    set: (value: string) => {
      if (stored.set(value)) {
        inMemory.delete(key);
      } else {
        stored.remove();
        inMemory.set(key, value);
      }
    },
    remove: () => {
      inMemory.delete(key);
      stored.remove();
    },
  };
}

function storedKeys() {
  try {
    return Object.keys(localStorage).filter((key) =>
      key.startsWith(`${prefix}:`),
    );
  } catch {
    return [];
  }
}

const allKeys = () => new Set([...storedKeys(), ...inMemory.keys()]);

function readCopy(value: string | null) {
  try {
    return copySchema.parse(JSON.parse(value ?? "null"));
  } catch {
    return null;
  }
}

const placeIn = (content: ReturnType<typeof readCopy>) =>
  content ? unsavedPlace(content.queue) : undefined;

function removeOthers(keys: Iterable<string>, sessionId: string | undefined) {
  for (const key of [...keys]) {
    const copy = openCopy(key);

    if (readCopy(copy.get())?.sessionId !== sessionId) copy.remove();
  }
}

export interface UnsentPlaces {
  version: PlacesVersion;
  queue: PositionQueue;
  movedAt: number;
}

export interface PositionJournal {
  copies: UnsentPlaces[];
  follow: () => () => void;
  timeMove: (last: number) => number;
  takeOver: (version: PlacesVersion) => void;
  takeBack: (left: UnsentPlaces) => void;
  forgetOtherWords: (version: PlacesVersion) => void;
  write: (
    queue: PositionQueue,
    version: PlacesVersion,
    movedAt: number,
  ) => void;
  isHeld: () => boolean;
}

export function openJournal(
  sessionId: string,
  textId: string,
): PositionJournal {
  const own = openCopy(`${prefix}:${crypto.randomUUID()}`);
  let latestMove = 0;

  function hear(value: string | null) {
    const content = readCopy(value);

    if (content?.sessionId !== sessionId || content.textId !== textId) {
      return null;
    }

    latestMove = Math.max(latestMove, content.writtenAt);
    return content;
  }

  const findCopies = () =>
    [...allKeys()].flatMap((key) => {
      const copy = openCopy(key);
      const value = copy.get();
      const content = hear(value);

      return content ? [{ copy, content, value }] : [];
    });
  const found = findCopies().toSorted(
    (a, b) => b.content.writtenAt - a.content.writtenAt,
  );

  return {
    copies: found.map(
      ({ content: { digest, textDigest, queue, writtenAt } }) => ({
        version: { digest, textDigest },
        queue,
        movedAt: writtenAt,
      }),
    ),
    follow: () => {
      const hearWrite = ({ key, newValue }: StorageEvent) => {
        if (key?.startsWith(`${prefix}:`)) hear(newValue);
      };

      window.addEventListener("storage", hearWrite);
      findCopies();

      return () => window.removeEventListener("storage", hearWrite);
    },
    timeMove: (last) => Math.max(Date.now(), last + 1, latestMove + 1),
    takeOver: (version) => {
      for (const { copy, content, value } of found) {
        if (haveSamePlaces(content, version) && copy.get() === value) {
          copy.remove();
        }
      }
    },
    takeBack: ({ version, queue, movedAt }) => {
      const left = unsavedPlace(queue);

      for (const { copy, content } of findCopies()) {
        const now = placeIn(content);

        if (
          content.writtenAt === movedAt &&
          haveSamePlaces(content, version) &&
          left &&
          now &&
          comparePoints(left, now) === 0
        ) {
          copy.remove();
        }
      }
    },
    forgetOtherWords: (version) => {
      for (const { copy, content } of found) {
        if (haveSamePlaces(content, version)) continue;

        if (readCopy(copy.get())?.writtenAt === content.writtenAt) {
          copy.remove();
        }
      }
    },
    write: (queue, { digest, textDigest }, movedAt) => {
      removeOthers(inMemory.keys(), sessionId);

      if (unsavedPlace(queue)) {
        own.set(
          JSON.stringify({
            sessionId,
            textId,
            digest,
            textDigest,
            writtenAt: movedAt,
            queue,
          }),
        );
      } else {
        own.remove();
      }
    },
    isHeld: () => own.get() !== null,
  };
}

export function clearExpiredJournals(currentSessionId: string | undefined) {
  removeOthers(allKeys(), currentSessionId);
}
