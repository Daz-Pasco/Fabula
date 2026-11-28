import type { ReadableText } from "@fabula/contracts/reader";
import type { Position } from "@fabula/contracts/reader/reading";
import { useEffect, useState } from "react";
import { useApp } from "../../../app/context";
import { useSession } from "../../../app/session";
import { readAgain } from "../../../shared/refresh-after-change";
import type { RenewText } from "../use-text-renewal";
import { openPosition } from "./open-position";

export function useReadingPosition(
  text: ReadableText,
  saved: Position | null,
  renew: RenewText,
) {
  const { orpc, queryClient } = useApp();
  const { id: sessionId } = useSession();
  const [conflict, setConflict] = useState<Position | null>(null);
  const [isLost, setIsLost] = useState(false);
  const [{ opening, sync }] = useState(() =>
    openPosition({
      sessionId,
      text,
      saved,
      save: (update, digest) =>
        orpc.reader.savePosition.call(
          { ...update, textId: text.id, digest },
          { context: { keepalive: true } },
        ),
      read: () => orpc.reader.position.call({ textId: text.id }),
      renew,
      onSaved: () =>
        void readAgain(queryClient, {
          affects:
            text.source.kind === "personal"
              ? orpc.reader.documents.key()
              : orpc.reader.recent.key(),
        }),
      onConflict: setConflict,
      onLost: () => setIsLost(true),
    }),
  );

  useEffect(() => sync.start(), [sync]);
  useEffect(() => sync.follow(text), [sync, text]);

  return {
    opening,
    move: sync.move,
    isLost,
    forgetLost: () => setIsLost(false),
    conflict: conflict && {
      elsewhere: conflict,
      accept: () => {
        sync.accept(conflict);
        setConflict(null);
      },
      refuse: () => {
        sync.refuse(conflict);
        setConflict(null);
      },
    },
  };
}
