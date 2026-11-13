import type { PositionUpdate, ReadableText } from "@fabula/contracts/reader";
import { hasPoint } from "@fabula/contracts/reader/outline";
import type { Position } from "@fabula/contracts/reader/reading";
import { haveSamePlaces, openJournal } from "./position-journal";
import { emptyQueue, unsavedPlace } from "./position-queue";
import { createPositionSync } from "./position-sync";

export function openPosition({
  sessionId,
  text,
  saved,
  ...server
}: {
  sessionId: string;
  text: ReadableText;
  saved: Position | null;
  save: (update: PositionUpdate, digest: string) => Promise<Position>;
  read: () => Promise<Position | null>;
  renew: (section: number) => Promise<ReadableText>;
  onSaved: () => void;
  onConflict: (elsewhere: Position) => void;
  onLost: () => void;
}) {
  const journal = openJournal(sessionId, text.id);
  const { copies } = journal;
  const latest = copies.find(({ version }) => haveSamePlaces(version, text));
  const outdated = copies.find(({ version }) => !haveSamePlaces(version, text));
  const unsaved = latest && unsavedPlace(latest.queue);
  const resumed =
    latest && unsaved && hasPoint(text.outline, unsaved)
      ? { ...latest, place: unsaved }
      : null;
  const opening = resumed?.place ?? saved?.at ?? text.outline.start;

  return {
    opening,
    sync: createPositionSync({
      ...server,
      queue: resumed?.queue ?? emptyQueue(saved?.revision ?? null),
      version: text,
      sentIn: resumed?.version ?? text,
      outdated,
      place: opening,
      movedAt: resumed?.movedAt ?? Date.now(),
      saved,
      journal,
    }),
  };
}
