import type { ReadableText } from "@fabula/contracts/reader";
import { editionsPerCheck } from "@fabula/contracts/reader/limits";
import {
  queryOptions,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useDeferredValue, useMemo } from "react";
import { useApp } from "../../app/context";
import type { AppOrpc } from "../../app/rpc";

export function readableQuery(orpc: AppOrpc, editions: { id: string }[]) {
  const ids = editions.map(({ id }) => id);
  return queryOptions({
    queryKey: orpc.reader.available.queryKey({ input: { editionIds: ids } }),
    queryFn: async ({ signal }) => {
      const checks = [];
      for (let i = 0; i < ids.length; i += editionsPerCheck) {
        const editionIds = ids.slice(i, i + editionsPerCheck);
        checks.push(orpc.reader.available.call({ editionIds }, { signal }));
      }
      return (await Promise.all(checks)).flat();
    },
    retry: false,
  });
}

export function textQuery(orpc: AppOrpc, textId: string) {
  return orpc.reader.text.queryOptions({
    input: { textId },
    staleTime: "static",
  });
}

export function sectionQuery(
  orpc: AppOrpc,
  { id, digest }: ReadableText,
  section: number,
) {
  return orpc.reader.section.queryOptions({
    input: { textId: id, digest, section },
    staleTime: "static",
  });
}

export function positionQuery(orpc: AppOrpc, textId: string) {
  return orpc.reader.position.queryOptions({
    input: { textId },
    staleTime: "static",
  });
}

export function bookmarksQuery(orpc: AppOrpc, textId: string) {
  return orpc.reader.bookmarks.list.queryOptions({ input: { textId } });
}

export function settingsQuery(orpc: AppOrpc) {
  return orpc.reader.settings.queryOptions({ staleTime: "static" });
}

export function useSectionsAround(text: ReadableText, section: number) {
  const { orpc } = useApp();
  const settled = useDeferredValue<number | null>(section, null);
  const last = text.outline.sections.length - 1;
  const { data: current } = useSuspenseQuery(sectionQuery(orpc, text, section));
  const { data: before } = useQuery({
    ...sectionQuery(orpc, text, section - 1),
    enabled: section > 0,
  });
  const { data: after } = useQuery({
    ...sectionQuery(orpc, text, section + 1),
    enabled: section < last,
  });

  return useMemo(
    () =>
      [before, current, after].flatMap((html, position) => {
        const index = section - 1 + position;
        const isWanted =
          index === section ||
          (settled !== null && Math.abs(index - settled) <= 1);

        return html !== undefined && isWanted ? [{ index, html }] : [];
      }),
    [before, current, after, section, settled],
  );
}
