import { limits } from "../limits";
import { isAboutOpenChapter, openChapter } from "./open-chapter";
import { fillEvenly, pickPassages } from "./pick-passages";
import type { ReadingMode } from "./reading-mode";

export const study: ReadingMode = {
  instructions:
    "The reader is studying the book. As the question requires, summarise, explain an idea, describe a character or show how a theme returns in several passages. When asked for questions to test themselves, the text of each claim is one question and its quote holds the answer.",
  choose: ({ passages, found, question: { question, readTo } }) =>
    isAboutOpenChapter(question)
      ? pickPassages(
          [...openChapter(passages, readTo), ...found],
          limits.context,
        )
      : fillEvenly(
          pickPassages(found, limits.context / 2),
          passages,
          limits.context,
        ),
};
