import type { AssistantSettings } from "@fabula/contracts/assistant/settings";
import type { ReadableText } from "@fabula/contracts/reader";
import type { Answer, Question } from "@fabula/contracts/reader/companion";
import { charactersLeft } from "@fabula/contracts/reader/outline";
import { comparePoints } from "@fabula/contracts/reader/text";
import { describeFailure } from "@fabula/db/errors";
import { isModelAvailable } from "../../../integrations/claude/haiku";
import { UnavailableError } from "../../../platform/failures";
import { throwIfUnwanted } from "../run-latest";
import { answerQuestion } from "./answer-question";
import { bookSource } from "./book-source";
import { keepSupported } from "./check-support";
import { collectPassages, type Passage } from "./collect-passages";
import { expandQuestion } from "./expand-question";
import { findCitations } from "./find-citations";
import { limits } from "./limits";
import { modes } from "./modes";
import { customize } from "./modes/custom";
import { pickPassages } from "./modes/pick-passages";
import { rankPassages } from "./rank-passages";
import {
  around,
  commonSpan,
  readSoFar,
  type Span,
  selectedSpan,
  wholeBook,
} from "./spans";

const insufficient: Answer = { status: "insufficient" };

const startOf = ({ range: { section, start } }: Passage) => ({
  section,
  offset: start,
});

function showPassages(passages: readonly Passage[]): Answer {
  if (passages.length === 0) return insufficient;

  return {
    status: "passages",
    passages: passages
      .slice(0, limits.passages)
      .map(({ range, text }) => ({ range, quote: text })),
  };
}

export async function askReader(
  text: ReadableText,
  question: Question,
  settings: AssistantSettings,
  signal: AbortSignal,
): Promise<Answer> {
  const { outline } = text;
  const isProtected = settings.avoidSpoilers;
  const book = isProtected
    ? readSoFar(outline, question.readTo)
    : wholeBook(outline);
  const source = bookSource(text);
  const collect = (span: Span) =>
    collectPassages(source, commonSpan(span, book), signal);
  const selected =
    question.selection && (await collect(selectedSpan(question)));

  if (selected?.length === 0) return insufficient;

  const passages = await collect(
    selected ? around(selectedSpan(question), limits.aroundSelection) : book,
  );

  if (passages.length === 0) return insufficient;

  if (!isModelAvailable()) {
    return showPassages(
      selected ?? (await rankPassages(passages, [question.question], signal)),
    );
  }

  const { mode, terms } = selected
    ? { mode: "passage" as const, terms: [] }
    : await expandQuestion(
        { question: question.question, language: outline.language },
        signal,
      );
  const found = terms.length
    ? await rankPassages(passages, [question.question, ...terms], signal)
    : [];
  const { instructions, choose } = customize(modes[mode], settings);
  const chosen = choose({ question, passages, found }).toSorted((a, b) =>
    comparePoints(startOf(a), startOf(b)),
  );

  const propose = () =>
    answerQuestion(
      {
        question: question.question,
        selection:
          selected &&
          pickPassages(selected, limits.context / 2)
            .map(({ text }) => text)
            .join("\n"),
        wishes: settings.wishes,
        instructions,
        passages: chosen,
        isUnfinished:
          isProtected &&
          charactersLeft(outline, question.readTo) > limits.credits,
      },
      signal,
    );

  try {
    for (let attempt = 0; attempt < limits.attempts; attempt++) {
      const proposed = await propose();
      if (proposed.length === 0) break;

      const claims = await keepSupported(
        findCitations(chosen, proposed),
        chosen,
        signal,
      );
      if (claims.length) return { status: "answered", claims };
    }

    return insufficient;
  } catch (error) {
    throwIfUnwanted(signal);

    console.error("reader.companion", describeFailure(error));

    if (found.length === 0) throw new UnavailableError();

    return showPassages(found);
  }
}
