import type {
  BookmarkCreation,
  BookmarkRemoval,
  NoteUpdate,
  ReadableText,
} from "@fabula/contracts/reader";
import { ORPCError } from "@orpc/client";
import { hashKey, onlineManager } from "@tanstack/react-query";
import { useRef } from "react";
import { useApp } from "../../../app/context";
import { type Operation, StartOver } from "../../../shared/operation";
import { hasCode } from "../../../shared/rpc-error";
import { useOperation } from "../../../shared/use-operation";
import { bookmarksQuery } from "../reader-queries";

function useAffected() {
  return { affects: useApp().orpc.reader.bookmarks.key() };
}

async function settled<Saved>(send: () => Promise<Saved>) {
  try {
    return await send();
  } catch (error) {
    if (error instanceof ORPCError || !onlineManager.isOnline()) throw error;

    return send();
  }
}

function useReadBookmark(textId: string) {
  const { orpc, queryClient } = useApp();

  return async ({ id }: { id: string }) => {
    const bookmarks = await queryClient.query({
      ...bookmarksQuery(orpc, textId),
      staleTime: 0,
    });

    return bookmarks.find((bookmark) => bookmark.id === id);
  };
}

interface NewBookmark extends BookmarkCreation {
  textDigest: string;
}

function haveSameWords(a: NewBookmark, b: NewBookmark) {
  return (
    a.textId === b.textId &&
    a.textDigest === b.textDigest &&
    hashKey([a.range]) === hashKey([b.range])
  );
}

export function useCreateBookmark(renew: () => Promise<ReadableText>) {
  const { orpc } = useApp();
  const sent = useRef<Operation<NewBookmark>>(undefined);

  return useOperation({
    send: async (asked: NewBookmark, operationId, isRepeated) => {
      if (sent.current?.operationId !== operationId) {
        sent.current = { operationId, change: asked };
      }

      const { change } = sent.current;
      const { textDigest, ...creation } = change;

      try {
        return await settled(() =>
          orpc.reader.bookmarks.create.call({ ...creation, operationId }),
        );
      } catch (error) {
        if (isRepeated && hasCode(error, "NOT_FOUND")) {
          throw new StartOver(change);
        }
        if (!hasCode(error, "TEXT_VERSION_CHANGED")) throw error;

        const { digest, textDigest: words } = await renew();

        if (words !== textDigest || digest === change.digest) throw error;

        throw new StartOver({ ...change, digest });
      }
    },
    reload: async () => null,
    isSame: haveSameWords,
    ...useAffected(),
  });
}

export function useEditNote(textId: string) {
  const { orpc } = useApp();

  return useOperation({
    send: async (change: NoteUpdate, operationId) => {
      const saved = await settled(() =>
        orpc.reader.bookmarks.editNote.call({ ...change, operationId }),
      );

      if ((saved.note ?? "") !== change.note) throw new ORPCError("CONFLICT");

      return saved;
    },
    reload: useReadBookmark(textId),
    ...useAffected(),
  });
}

export function useRemoveBookmark(textId: string) {
  const { orpc } = useApp();

  return useOperation({
    send: (change: BookmarkRemoval, operationId) =>
      settled(() =>
        orpc.reader.bookmarks.remove.call({ ...change, operationId }),
      ),
    reload: useReadBookmark(textId),
    mutationKey: orpc.reader.bookmarks.remove.key(),
    ...useAffected(),
  });
}
