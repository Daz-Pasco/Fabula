import { limits } from "../limits";
import { pickPassages } from "./pick-passages";
import type { ReadingMode } from "./reading-mode";

export const passageAnalysis: ReadingMode = {
  protects: ({ protect }) => protect,
  scope: "selection",
  instructions:
    "The passages are the words the reader selected. Explain what the question asks about them: the language, a term, an image, the argument or the tone. Quote the words you are explaining.",
  find: async (passages) => passages,
  choose: (found) => pickPassages(found, limits.context),
};
