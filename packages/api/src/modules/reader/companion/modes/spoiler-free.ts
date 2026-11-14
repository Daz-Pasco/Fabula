import { limits } from "../limits";
import { latestPassages, pickPassages } from "./pick-passages";
import type { ReadingMode } from "./reading-mode";

export const spoilerFree: ReadingMode = {
  protects: () => true,
  scope: "book",
  instructions:
    "The reader is coming back to the book and wants to remember what they have already read. Recall the facts and the characters met so far that answer the question.",
  find: (passages, _question, search) => search(passages),
  choose: (found, passages, { readTo }) =>
    pickPassages(
      [
        ...pickPassages(found, limits.context / 2),
        ...latestPassages(passages, readTo),
      ],
      limits.context,
    ),
};
