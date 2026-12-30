import { comparePoints, type TextPoint } from "@fabula/contracts/reader/text";
import type { Passage } from "../collect-passages";

const lengthOf = (passages: readonly Passage[]) =>
  passages.reduce((total, { text }) => total + text.length, 0);

export function pickPassages(passages: readonly Passage[], characters: number) {
  const picked = new Set<Passage>();
  let left = characters;

  for (const passage of passages) {
    if (picked.has(passage)) continue;

    left -= passage.text.length;
    if (left < 0) break;
    picked.add(passage);
  }

  return [...picked];
}

export function latestPassages(passages: readonly Passage[], at: TextPoint) {
  return passages
    .filter(
      ({ range: { section, start } }) =>
        comparePoints({ section, offset: start }, at) < 0,
    )
    .toReversed();
}

export function fillEvenly(
  picked: readonly Passage[],
  passages: readonly Passage[],
  characters: number,
) {
  const others = passages.filter((passage) => !picked.includes(passage));
  const left = characters - lengthOf(picked);
  const step = Math.max(1, lengthOf(others) / Math.max(1, left));
  const spread = others.filter(
    (_, index) => Math.floor(index / step) > Math.floor((index - 1) / step),
  );

  return pickPassages([...picked, ...spread], characters);
}
