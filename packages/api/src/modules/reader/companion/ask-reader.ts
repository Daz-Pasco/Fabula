import type { ReadableText } from "@fabula/contracts/reader";
import type {
  Answer,
  Claim,
  Question,
} from "@fabula/contracts/reader/companion";
import { comparePoints } from "@fabula/contracts/reader/text";
import { describeFailure } from "@fabula/db/errors";
import { isModelAvailable } from "../../../integrations/openai/luna";
import { throwIfUnwanted } from "../run-latest";
import { answerQuestion } from "./answer-question";
import { bookSource } from "./book-source";
import { checkSupport } from "./check-support";
import { collectPassages, type Passage } from "./collect-passages";
import { expandQuestion } from "./expand-question";
import { type CitedClaim, findCitations } from "./find-citations";
import { limits } from "./limits";
import { modes } from "./modes";
import { rankPassages } from "./rank-passages";
import { commonSpan, readSoFar, selectedSpan, wholeBook } from "./spans";

const startOf = ({ range: { section, start } }: Passage) => ({
  section,
  offset: start,
});

const showPassages = (
  passages: readonly Passage[],
  providerAvailable: boolean,
): Answer => ({
  status: "passages",
  providerAvailable,
  passages: passages
    .slice(0, limits.passages)
    .map(({ range, text }) => ({ range, quote: text })),
});

async function hideUnproven(
  { text, ...evidence }: CitedClaim,
  signal: AbortSignal,
): Promise<Claim> {
  if (text === null) return { ...evidence, text: null, support: "unchecked" };
  const support = await checkSupport(
    { quote: evidence.quote, claim: text },
    signal,
  );

  return support === "verified"
    ? { ...evidence, text, support }
    : { ...evidence, text: null, support };
}

export async function askReader(
  text: ReadableText,
  question: Question,
  signal: AbortSignal,
): Promise<Answer> {
  const { outline } = text;
  const reading = modes[question.mode];
  const isProtected = reading.protects(question);
  const bookSpan = isProtected
    ? readSoFar(outline, question.readTo)
    : wholeBook(outline);
  const passages = await collectPassages(
    bookSource(text),
    reading.scope === "selection"
      ? commonSpan(selectedSpan(question), bookSpan)
      : bookSpan,
    signal,
  );

  if (passages.length === 0) return { status: "insufficient" };

  const canAnswer = question.action === "ask" && isModelAvailable();
  const found = await reading.find(passages, question, async (some) =>
    rankPassages(
      some,
      canAnswer
        ? await expandQuestion(
            { question: question.question, language: outline.language },
            signal,
          )
        : [question.question],
      signal,
    ),
  );

  if (question.action === "find") {
    return found.length
      ? showPassages(found, true)
      : { status: "insufficient" };
  }

  const chosen = reading.choose(found, passages, question);

  if (chosen.length === 0) return { status: "insufficient" };

  if (!canAnswer) return showPassages(found.length ? found : chosen, false);

  const ordered = chosen.toSorted((a, b) =>
    comparePoints(startOf(a), startOf(b)),
  );

  try {
    const claims = findCitations(
      ordered,
      await answerQuestion(
        { question, reading, passages: ordered, isProtected },
        signal,
      ),
      isProtected,
    );

    if (claims.length === 0) return { status: "insufficient" };

    return {
      status: "answered",
      claims: isProtected
        ? await Promise.all(claims.map((claim) => hideUnproven(claim, signal)))
        : claims.map((claim) => ({ ...claim, support: "unchecked" })),
    };
  } catch (error) {
    throwIfUnwanted(signal);

    console.error("reader.companion", describeFailure(error));

    return showPassages(found.length ? found : chosen, false);
  }
}
