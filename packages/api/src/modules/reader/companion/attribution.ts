import { cutsSentence, sentences } from "../sentences";

const closer = String.raw`\p{Pf}"'`;
const invisible = String.raw`\p{Cf}\p{Mn}`;
const closedLine = `[!?][${closer}${invisible}]*[${closer}]`;
const gap = String.raw`[\p{Zs}\t${invisible}]*`;

const everyClosedLine = new RegExp(closedLine, "gu");
const isAfterClosedLine = new RegExp(`(?<=${closedLine}${gap})`, "uy");
const spaces = new RegExp(gap, "uy");
const noteNumber = /\d+/y;

const name = String.raw`\p{Lu}[\p{L}'’.-]*\p{Zs}+`;
const verb =
  "said|asked|replied|answered|shouted|whispered|lied|disse|chiese|rispose|gridò|esclamò|mormorò|sussurrò|mentì";
const attribution = new RegExp(`^(?:${name}){1,4}(?:${verb})[.!?…]$`, "u");

type IsNote = (at: number) => boolean;

function skip(pattern: RegExp, text: string, from: number) {
  pattern.lastIndex = from;
  return pattern.test(text) ? pattern.lastIndex : from;
}

export function pastNote(text: string, at: number, isNote: IsNote) {
  const next = skip(spaces, text, at);

  return isNote(next) ? skip(spaces, text, skip(noteNumber, text, next)) : next;
}

export function cutsDialogue(text: string, at: number, isNote: IsNote) {
  isAfterClosedLine.lastIndex = at;
  if (!isAfterClosedLine.test(text)) return false;

  const next = pastNote(text, at, isNote);
  return /^[\p{L}\p{Pd},;:]/u.test(text.slice(next, next + 2));
}

export function* followedLines(text: string, isNote: IsNote, isCut: boolean) {
  for (const { index, 0: marks } of text.matchAll(everyClosedLine)) {
    const line = index + marks.length;
    const next = pastNote(text, line, isNote);
    const followed =
      next === text.length ? isCut : /^\p{L}/u.test(text.slice(next, next + 2));
    if (followed) yield line;
  }
}

export function endOfAttribution(text: string, line: number, isNote: IsNote) {
  const start = pastNote(text, line, isNote);
  const rest = text.slice(start);
  const sentence = rest.slice(0, sentences(rest).next().value?.end);

  const continues = /^\p{Ll}/u.test(sentence);
  const stop = [...sentence.matchAll(/[\n\d]/g)].find(({ index, 0: found }) =>
    found === "\n"
      ? !continues
      : isNote(start + index) && !cutsSentence(text, start + index),
  );
  const words = sentence.slice(0, stop?.index).trimEnd();

  return continues || attribution.test(words.normalize("NFC"))
    ? start + words.length
    : null;
}
