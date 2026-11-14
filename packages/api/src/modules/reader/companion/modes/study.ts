import { limits } from "../limits";
import { isAboutOpenChapter, openChapter } from "./open-chapter";
import { pickPassages } from "./pick-passages";
import type { ReadingMode } from "./reading-mode";

export const study: ReadingMode = {
  protects: ({ protect }) => protect,
  scope: "book",
  instructions:
    "The reader is studying the book. As the question requires, summarise, explain an idea or show how it returns in several passages, with a separate claim for what each passage says. When asked for questions to test themselves, the text of each claim is one question and its quote holds the answer.",
  find: (passages, _question, search) => search(passages),
  choose: (found, passages, { question, readTo }) =>
    pickPassages(
      [
        ...(isAboutOpenChapter(question) ? openChapter(passages, readTo) : []),
        ...found,
      ],
      limits.context,
    ),
};
