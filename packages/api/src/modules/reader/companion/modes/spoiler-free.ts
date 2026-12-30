import { limits } from "../limits";
import { fillEvenly, latestPassages, pickPassages } from "./pick-passages";
import type { ReadingMode } from "./reading-mode";

export const spoilerFree: ReadingMode = {
  instructions:
    "The reader wants to remember what they have already read. Recall the facts and the characters met so far that answer the question. For a recap, tell the main events in the order of the book from the beginning to the last ones the reader has read.",
  choose: ({ passages, found, question: { readTo } }) =>
    fillEvenly(
      pickPassages(
        [
          ...pickPassages(found, limits.context / 2),
          ...pickPassages(latestPassages(passages, readTo), limits.context / 4),
          ...pickPassages(passages.toReversed(), limits.context / 5),
        ],
        limits.context,
      ),
      passages,
      limits.context,
    ),
};
