import type {
  PassageToSpeak,
  ReadableText,
  SpokenPassage,
} from "@fabula/contracts/reader";
import { hasPoint } from "@fabula/contracts/reader/outline";
import { maxSpokenLength, synthesize } from "../../integrations/speech";
import { NotFoundError } from "../../platform/failures";
import { type Narration, narrate } from "./narration";
import { sentences } from "./sentences";
import { readSectionFile } from "./text-store";

const pause = /[!?…,;:][^\p{L}\p{N}\s]* |[–—]/gu;

const unseen = String.raw`[\s\p{Cf}\p{Cs}]`;
const unseenBefore = new RegExp(`^${unseen}+`, "u");
const unseenAfter = new RegExp(`${unseen}+$`, "u");

function lengthOfPhrase(text: string) {
  const near = text.slice(0, 2 * maxSpokenLength);
  const end = sentences(near).next().value?.end ?? near.length;

  let room = maxSpokenLength;
  let limit = 0;
  for (const character of near.slice(0, end)) {
    room -= /\p{Nd}/u.test(character) ? 8 : character.length;
    if (room < 0) break;
    limit += character.length;
  }
  if (limit === end) return end;

  const whole = near.slice(0, limit);
  const last = [...whole.matchAll(pause)].at(-1);
  const afterPause = last ? last.index + last[0].length : 0;

  if (afterPause > limit / 2) return afterPause;

  return whole.lastIndexOf(" ") + 1 || limit;
}

function* phrasesBetween(
  { text, edges }: Narration,
  from: number,
  end: number,
) {
  let start = from;

  for (const edge of edges) {
    const limit = Math.min(edge, end);

    while (start < limit) {
      const rest = text.slice(start, limit);
      const phrase = rest.slice(0, lengthOfPhrase(rest));
      const visible = phrase.replace(unseenBefore, "");
      const first = start + phrase.length - visible.length;
      const words = visible.replace(unseenAfter, "");

      start += phrase.length;

      if (/[\p{L}\p{N}]/u.test(words)) {
        yield {
          start: first,
          end: first + words.length,
          words: words.replace(/\p{Cf}/gu, "").replace(/ +/g, " "),
        };
      }
    }
  }
}

export async function speak(
  text: ReadableText,
  { voice, from: { section, offset }, end }: PassageToSpeak,
  signal: AbortSignal,
): Promise<SpokenPassage | null> {
  if (!hasPoint(text.outline, { section, offset: end ?? offset })) {
    throw new NotFoundError();
  }

  const narration = narrate(await readSectionFile(text, section), {
    withCredits: end !== undefined,
  });

  for (const phrase of phrasesBetween(
    narration,
    offset,
    end ?? narration.text.length,
  )) {
    signal.throwIfAborted();

    const audio = await synthesize({ voice, text: phrase.words }, signal);

    if (audio) {
      return {
        range: { section, start: phrase.start, end: phrase.end },
        audio,
      };
    }
  }

  return null;
}
