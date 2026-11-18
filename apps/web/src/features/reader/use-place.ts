import type { ReadableText } from "@fabula/contracts/reader";
import type { TextPoint } from "@fabula/contracts/reader/text";
import type { PagerDirection } from "@fabula/ui/primitives/pager";
import { toast } from "@fabula/ui/primitives/toaster";
import { onlineManager } from "@tanstack/react-query";
import { useLayoutEffect, useRef, useState } from "react";
import { useApp } from "../../app/context";
import { hasCode } from "../../shared/rpc-error";
import { sectionTextAround } from "./page/find-section";
import { sectionQuery } from "./reader-queries";
import type { RenewText } from "./use-text-renewal";

function letGoOfOtherSections(section: number) {
  const active = document.activeElement;
  const focused = active && sectionTextAround(active);

  if (focused && focused.index !== section) {
    focused.text
      .closest<HTMLElement>("[data-book-view][tabindex], main")
      ?.focus({ preventScroll: true });
  }

  const selection = document.getSelection();
  const selected =
    selection?.anchorNode && sectionTextAround(selection.anchorNode);

  if (selected && selected.index !== section) selection.removeAllRanges();
}

type Arrival = "arrived" | "failed" | "superseded";

export function usePlace(
  text: ReadableText,
  start: TextPoint,
  renew: RenewText,
  onMove: (place: TextPoint) => void,
) {
  const { orpc, queryClient } = useApp();
  const [place, setPlace] = useState(start);
  const wanted = useRef(start);
  const isOpen = useRef(false);

  useLayoutEffect(() => {
    isOpen.current = true;

    return () => {
      isOpen.current = false;
    };
  }, []);

  async function loadFromNewVersion(section: number): Promise<Arrival> {
    const next = await renew(place.section);

    if (next.textDigest !== text.textDigest) return "superseded";

    await queryClient.query(sectionQuery(orpc, next, section));
    return "arrived";
  }

  async function load(section: number): Promise<Arrival> {
    if (!onlineManager.isOnline()) return "failed";

    try {
      await queryClient.query(sectionQuery(orpc, text, section));
      return "arrived";
    } catch (error) {
      if (
        !hasCode(error, "TEXT_VERSION_CHANGED") &&
        !hasCode(error, "NOT_FOUND")
      ) {
        return "failed";
      }
    }

    try {
      return await loadFromNewVersion(section);
    } catch {
      return "failed";
    }
  }

  function arriveAt(next: TextPoint) {
    letGoOfOtherSections(next.section);

    setPlace(next);
    onMove(next);
  }

  async function goTo(next: TextPoint, signal?: AbortSignal): Promise<Arrival> {
    const { queryKey } = sectionQuery(orpc, text, next.section);

    wanted.current = next;

    if (queryClient.getQueryData(queryKey) === undefined) {
      const arrival = await load(next.section);

      if (
        !isOpen.current ||
        signal?.aborted ||
        wanted.current !== next ||
        arrival === "superseded"
      ) {
        return "superseded";
      }

      if (arrival === "failed") {
        toast.error("Could not load these pages. Try again.", {
          id: "pages",
        });
        return "failed";
      }
    }

    arriveAt(next);

    return "arrived";
  }

  return {
    place,
    goTo,
    arriveAt,
    stay: () => {
      wanted.current = place;
    },
    leave: (section: number, direction: PagerDirection) => {
      const next = section + direction;
      const length = text.outline.sections[next]?.length;

      if (length !== undefined) {
        void goTo({ section: next, offset: direction === 1 ? 0 : length });
      }
    },
  };
}
