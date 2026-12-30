import { limits } from "../limits";
import { pickPassages } from "./pick-passages";
import type { ReadingMode } from "./reading-mode";

export const passageAnalysis: ReadingMode = {
  instructions:
    "The question is about the words in `selection`, which the reader has just selected. The passages are the page around them: use them to understand who is speaking and what is happening. Explain what the question asks: the meaning, the language, a term, an image, the argument or the tone. Do not just repeat the selected words. Quote the selection or the words near it that you are explaining.",
  choose: ({ passages }) => pickPassages(passages, limits.context),
};
