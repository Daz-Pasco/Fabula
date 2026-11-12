import { unseen } from "../match-words";
import { cutsSentence } from "../sentences";
import { cutsDialogue } from "./attribution";

export const edges =
  /^(?:(?![-‐‑‒–—―]?(?:[.,]?\p{N}|\p{Sc}))[^\p{L}\p{N}\p{Sc}\p{Sm}%°])+|[^\p{L}\p{N}\p{Sc}\p{Sm}%°]+$/gu;

const wordGoesOn = {
  before: new RegExp(`(?<=[\\p{L}\\p{N}]${unseen}|\\p{L}['‘’ʼ′])$`, "u"),
  after: new RegExp(`^(?:${unseen}[\\p{L}\\p{N}]|['‘’ʼ′]\\p{L})`, "u"),
};
const numberGoesOn = {
  before: /(?<=\p{N}[:/]|[-‐‑‒–—―.,\p{Sc}\p{Sm}])$/u,
  after: /^(?:[.,:/]\p{N}|[\p{Sc}\p{Sm}%°])/u,
};

export function isWhole(before: string, words: string, after: string) {
  return !(
    wordGoesOn.before.test(before) ||
    wordGoesOn.after.test(after) ||
    (/^(?:[.,]?\p{N}|\p{Sc})/u.test(words) &&
      numberGoesOn.before.test(before)) ||
    (/\p{N}$/u.test(words) && numberGoesOn.after.test(after))
  );
}

export function afterQuote(
  after: string,
  offset: number,
  noteStarts?: ReadonlySet<number>,
) {
  const marker = noteStarts && /^[.,:]?(?=\d)/.exec(after);
  return marker && noteStarts.has(offset + marker[0].length) ? "" : after;
}

export function quoteLimits(
  section: string,
  start: number,
  text: string,
  noteStarts?: ReadonlySet<number>,
) {
  const words = text.replace(edges, "");
  const first = text.indexOf(words);
  const last = first + words.length;
  const before = section.slice(0, start + first);
  const after = afterQuote(
    section.slice(start + last),
    start + last,
    noteStarts,
  );

  const end = start + text.length;

  return {
    from: isWhole(before, words, "") ? 0 : first + 1,
    to: isWhole("", words, after) ? text.length : last - 1,
    cutBefore: cutsSentence(section, start),
    cutAfter:
      cutsSentence(section, end) ||
      cutsDialogue(section, end, (at) => noteStarts?.has(at) ?? false),
  };
}
