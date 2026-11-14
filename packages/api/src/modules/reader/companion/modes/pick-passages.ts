import { comparePoints, type TextPoint } from "@fabula/contracts/reader/text";
import type { Passage } from "../collect-passages";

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
