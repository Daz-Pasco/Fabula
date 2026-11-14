import type { TextRange } from "@fabula/contracts/reader/text";
import { quoteLimits } from "./quote-limits";
import type { Span } from "./spans";

export const omitted = "\f";

interface SourceText {
  text: string;
  noteStarts?: ReadonlySet<number>;
}

export interface PassageSource {
  sections: readonly unknown[];
  readText: (section: number) => Promise<SourceText>;
}

export interface Passage extends SourceText {
  range: TextRange;
  limits: ReturnType<typeof quoteLimits>;
}

const keptParts = new RegExp(`[^${omitted}]+`, "g");

const passageLength = 800;

const breaks = [/\n/g, /[.!?…][^\p{L}\p{N}\s]*\s/gu, /\s/g];

function endOfPassage(text: string, start: number) {
  const whole = text.slice(start, start + passageLength);

  if (start + passageLength >= text.length) return text.length;

  for (const pattern of breaks) {
    const last = [...whole.matchAll(pattern)].at(-1);
    const end = last ? last.index + last[0].length : 0;

    if (end > passageLength / 2) return start + end;
  }

  return start + passageLength;
}

function* splitText(
  section: number,
  { text: original, noteStarts }: SourceText,
  from: number,
  to: number,
): Generator<Passage> {
  const text = original.slice(0, to);
  let start = from;

  while (start < text.length) {
    const end = endOfPassage(text, start);
    const words = text.slice(start, end).trimEnd();
    const visible = words.trimStart();
    const first = start + words.length - visible.length;

    if (visible) {
      yield {
        range: { section, start: first, end: first + visible.length },
        text: visible,
        limits: quoteLimits(original, first, visible, noteStarts),
        noteStarts,
      };
    }

    start = end;
  }
}

export async function collectPassages(
  { sections, readText }: PassageSource,
  { from, to }: Span,
  signal: AbortSignal,
) {
  const passages: Passage[] = [];

  for (const section of sections.keys()) {
    if (section < from.section) continue;
    if (section > to.section) break;

    signal.throwIfAborted();

    const source = await readText(section);
    const end = section === to.section ? to.offset : source.text.length;
    const start = section === from.section ? from.offset : 0;

    for (const { index, 0: part } of source.text
      .slice(start, end)
      .matchAll(keptParts)) {
      const first = start + index;

      passages.push(...splitText(section, source, first, first + part.length));
    }
  }

  return passages;
}
