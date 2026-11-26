import type { SpokenPassage } from "@fabula/contracts/reader";
import type { TextPoint, TextRange } from "@fabula/contracts/reader/text";

export interface Playback {
  range: TextRange | null;
  paused: boolean;
}

interface Reading {
  from: TextPoint;
  end?: number;
  speed: number;
  paused: boolean;
  next: (from: TextPoint, signal: AbortSignal) => Promise<SpokenPassage | null>;
  show: (
    at: TextPoint,
    signal: AbortSignal,
    progress?: number,
  ) => Promise<boolean>;
  update: (playback: Playback) => void;
  finish: (error?: unknown) => void;
}

export function listen(reading: Reading) {
  const audio = new Audio();
  const controller = new AbortController();
  const { signal } = controller;
  let { from, speed, paused } = reading;
  let range: TextRange | null = null;

  function setSource(file?: File) {
    if (audio.src) URL.revokeObjectURL(audio.src);
    if (file) audio.src = URL.createObjectURL(file);
    else audio.removeAttribute("src");
  }

  function stop() {
    controller.abort();
    audio.ontimeupdate = audio.onended = audio.onpause = audio.onerror = null;
    audio.pause();
    setSource();
    audio.load();
  }

  function pause() {
    paused = true;
    audio.pause();
    reading.update({ range, paused });
  }

  async function play() {
    paused = false;
    reading.update({ range, paused });
    try {
      await audio.play();
    } catch (error) {
      if (signal.aborted || paused) return;
      if (error instanceof DOMException && error.name === "NotAllowedError")
        pause();
      else reading.finish(error);
    }
  }

  function prepare(at: TextPoint) {
    return reading.next(at, signal).then(
      (passage) => ({ passage }),
      (error: unknown) => ({ error }),
    );
  }

  function following(result: Awaited<ReturnType<typeof prepare>>) {
    if (signal.aborted || "error" in result || !result.passage) return result;
    const { section, end } = result.passage.range;
    return prepare({ section, offset: end });
  }

  let ready = prepare(from);
  let ahead = ready.then(following);

  async function advance() {
    range = null;
    reading.update({ range, paused });
    const result = await ready;

    if (signal.aborted) return;
    if ("error" in result) return reading.finish(result.error);
    if (!result.passage) return reading.finish();

    const { range: words, audio: file } = result.passage;
    from = { section: words.section, offset: words.start };
    const shown = await reading.show(from, signal);

    if (signal.aborted) return;
    if (!shown) return reading.finish();

    range = words;
    setSource(file);
    audio.playbackRate = speed;
    ready = ahead;
    ahead = ready.then(following);

    audio.ontimeupdate = () => {
      if (paused || audio.paused || !audio.duration) return;
      const progress = audio.currentTime / audio.duration;
      const offset =
        words.start + Math.floor(progress * (words.end - words.start));
      if (offset < words.end) void reading.show(from, signal, offset);
    };

    audio.onended = () => {
      audio.ontimeupdate = null;
      from = { section: words.section, offset: words.end };
      void advance();
    };
    if (paused) reading.update({ range, paused });
    else void play();
  }

  audio.onerror = () => reading.finish(audio.error);
  audio.onpause = () => {
    if (!audio.ended && audio.paused && !paused) pause();
  };
  void advance();

  return {
    stop,
    toggle: () => (paused ? void play() : pause()),
    changeSpeed: (rate: number) => {
      speed = audio.playbackRate = rate;
    },
    current: () => ({ from, end: reading.end, paused }),
  };
}
