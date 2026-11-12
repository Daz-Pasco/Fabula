const splitter = new Intl.Segmenter("en", { granularity: "sentence" });

const abbreviation =
  /(?<!\p{L})(?:(?!I)\p{Lu}|Mrs?|Ms|Dr|St|Prof|Rev|Capt|Col|Gen|Lt|Sgt|Hon|Messrs|Mme|Mlle|Sig|Dott)\.\s*$/u;

function continues(before: string, after: string) {
  return abbreviation.test(before) || /^\s*\p{Ll}/u.test(after);
}

export function* sentences(text: string) {
  let start = 0;
  for (const { index, segment } of splitter.segment(text)) {
    const end = index + segment.length;
    if (end < text.length && continues(segment, text.slice(end))) continue;
    yield { start, end };
    start = end;
  }
}

const closing = /[\p{Cf}\p{Mn}]*[\p{Pe}\p{Pf}"']/uy;

export function cutsSentence(text: string, at: number) {
  if (at === 0 || at === text.length) return false;
  const before = text.slice(Math.max(0, at - 32), at);
  const after = text.slice(at, at + 32);
  if (/[\n\f]\s*$/.test(before) || /^\s*[\n\f]/.test(after)) return false;
  closing.lastIndex = at;
  return (
    !/\p{Sentence_Terminal}[\p{Pe}\p{Pf}"']*\s*$/u.test(before) ||
    closing.test(text) ||
    continues(before, after)
  );
}
