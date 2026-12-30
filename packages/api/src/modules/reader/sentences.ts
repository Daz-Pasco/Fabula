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
