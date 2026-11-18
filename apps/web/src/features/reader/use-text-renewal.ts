import type { ReadableText } from "@fabula/contracts/reader";
import { notifyManager, type QueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useApp } from "../../app/context";
import type { AppOrpc } from "../../app/rpc";
import { hasCode } from "../../shared/rpc-error";
import {
  bookmarksQuery,
  positionQuery,
  sectionQuery,
  textQuery,
} from "./reader-queries";

export type RenewText = (section: number) => Promise<ReadableText>;

async function renewText(
  { orpc, queryClient }: { orpc: AppOrpc; queryClient: QueryClient },
  textId: string,
  section: number,
) {
  const { queryKey } = textQuery(orpc, textId);
  const current = queryClient.getQueryData(queryKey);
  const next = await orpc.reader.text.call({ textId });

  if (next.digest === current?.digest) return next;

  let first = section;

  if (next.textDigest !== current?.textDigest) {
    const saved = await queryClient.query({
      ...positionQuery(orpc, textId),
      staleTime: 0,
    });

    first = (saved?.at ?? next.outline.start).section;
    void queryClient.invalidateQueries(bookmarksQuery(orpc, textId));
  }

  await queryClient.query(sectionQuery(orpc, next, first));

  const latest = queryClient.getQueryData(queryKey);
  const isOvertaken = latest !== undefined && latest.digest !== current?.digest;

  if (!isOvertaken) queryClient.setQueryData(queryKey, next);
  await new Promise<void>((resolve) => notifyManager.schedule(resolve));

  return isOvertaken ? latest : next;
}

export function useTextRenewal(textId: string) {
  const app = useApp();
  const [isGone, setIsGone] = useState(false);
  const [renew] = useState((): RenewText => {
    let onItsWay: Promise<ReadableText> | null = null;

    return (section) => {
      onItsWay ??= renewText(app, textId, section)
        .catch((error: unknown) => {
          if (hasCode(error, "NOT_FOUND")) setIsGone(true);
          throw error;
        })
        .finally(() => {
          onItsWay = null;
        });

      return onItsWay;
    };
  });

  return { renew, isGone };
}
