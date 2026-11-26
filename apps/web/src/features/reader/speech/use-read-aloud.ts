import type { ReadableText, Voice } from "@fabula/contracts/reader";
import type { TextPoint } from "@fabula/contracts/reader/text";
import { toast } from "@fabula/ui/primitives/toaster";
import {
  type RefObject,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useApp } from "../../../app/context";
import { hasCode } from "../../../shared/rpc-error";
import { sectionTextIn, viewAround } from "../page/find-section";
import { firstWords } from "../page/first-words";
import { boxAt } from "../page/text-map";
import { visibleEnd } from "../page/visible-end";
import type { usePlace } from "../use-place";
import type { RenewText } from "../use-text-renewal";
import { listen, type Playback } from "./player";

const settling = 600;

function inSight(book: Element, { section, offset }: TextPoint) {
  const text = sectionTextIn(book, section);
  const view = text && viewAround(text)?.getBoundingClientRect();
  const box = view && boxAt(text, offset);

  return (
    box &&
    box.left >= view.left &&
    box.left < view.right &&
    box.top >= view.top &&
    box.bottom <= view.bottom
  );
}

export function useReadAloud(
  text: ReadableText,
  book: RefObject<HTMLElement | null>,
  { place, goTo, stay }: ReturnType<typeof usePlace>,
  renew: RenewText,
  blocked: boolean,
) {
  const { orpc } = useApp();
  const player = useRef<ReturnType<typeof listen> | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const controls = useRef<HTMLElement>(null);
  const [playback, update] = useState<Playback | null>(null);
  const follows = useRef(true);
  const movedAt = useRef(0);
  const shown = useRef<number | null>(null);
  const [isAway, setIsAway] = useState(false);
  const { id, digest, outline } = text;
  const [voice, setVoice] = useState<Voice>(() =>
    /^en-GB\b/i.test(outline.language) ? "bf_emma" : "af_heart",
  );
  const [speed, setSpeed] = useState(1);

  const stop = useCallback(() => {
    if (!player.current) return;
    if (controls.current?.contains(document.activeElement))
      opener.current?.focus({ preventScroll: true });
    player.current.stop();
    player.current = null;
    update(null);
    setIsAway(false);
  }, []);

  useLayoutEffect(() => {
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, [stop, id, digest, blocked]);

  function here() {
    if (
      book.current &&
      place.offset === outline.sections[place.section]?.length
    ) {
      const words = firstWords(book.current, place.section);
      if (words) return { section: place.section, offset: words.start };
    }
    return place;
  }

  function play(
    from: TextPoint,
    end: number | undefined,
    chosen: Voice,
    paused: boolean,
  ) {
    if (blocked) return;
    player.current?.stop();
    stay();
    shown.current = place.section;

    player.current = listen({
      from,
      end,
      speed,
      paused,
      update,
      async next(at, signal) {
        for (
          let section = at.section;
          section < outline.sections.length;
          section++
        ) {
          const offset = section === at.section ? at.offset : 0;
          const limit = end ?? outline.sections[section]?.length;
          if (limit && offset < limit) {
            signal.throwIfAborted();
            const passage = await orpc.reader.speak.call(
              {
                textId: id,
                digest,
                voice: chosen,
                from: { section, offset },
                end,
              },
              { signal },
            );
            if (passage) return passage;
          }
          if (end !== undefined) break;
        }
        if (at === from && !signal.aborted)
          toast.info("No text to read aloud here.", { id: "speech" });
        return null;
      },
      async show(at, signal, progress = at.offset) {
        const spoken = { section: at.section, offset: progress };
        const isInSight = !!book.current && !!inSight(book.current, spoken);

        if (!follows.current) {
          setIsAway(!isInSight);
          follows.current =
            isInSight && performance.now() - movedAt.current > settling;
          if (!follows.current) return true;
        }
        if (isInSight) {
          shown.current = at.section;
          return true;
        }

        let next = at;
        if (shown.current === at.section && book.current) {
          const end = visibleEnd(book.current, at);
          if (end.offset > at.offset && end.offset <= progress) next = end;
        }
        const arrival = await goTo(next, signal);

        if (arrival === "arrived") shown.current = at.section;
        return arrival !== "failed";
      },
      finish(error) {
        stop();
        if (!error) return;
        if (
          hasCode(error, "TEXT_VERSION_CHANGED") ||
          hasCode(error, "NOT_FOUND")
        ) {
          void renew(shown.current ?? place.section).catch(() => {});
        }
        toast.error(
          hasCode(error, "TOO_MANY_REQUESTS")
            ? "Reading aloud was interrupted."
            : "Could not read aloud. Try again.",
          { id: "speech" },
        );
      },
    });
  }

  return {
    opener,
    controls,
    playback,
    isAway,
    voice,
    speed,
    start(from: TextPoint = here(), end?: number) {
      follows.current = true;
      setIsAway(false);
      play(from, end, voice, false);
    },
    stop,
    letGo() {
      follows.current = false;
      movedAt.current = performance.now();
    },
    keepMoving() {
      movedAt.current = performance.now();
    },
    look() {
      const spoken = player.current?.current().from;

      if (follows.current || !spoken || !book.current) return;

      setIsAway(!inSight(book.current, spoken));
    },
    async rejoin() {
      const spoken = player.current?.current().from;

      if (!spoken) return;

      follows.current = true;
      shown.current = null;
      setIsAway(false);
      if ((await goTo(spoken)) !== "failed") return;

      follows.current = false;
      setIsAway(true);
    },
    toggle: () => player.current?.toggle(),
    changeVoice(next: Voice) {
      setVoice(next);
      const current = player.current?.current();
      if (current) play(current.from, current.end, next, current.paused);
    },
    changeSpeed(rate: number) {
      setSpeed(rate);
      player.current?.changeSpeed(rate);
    },
  };
}
