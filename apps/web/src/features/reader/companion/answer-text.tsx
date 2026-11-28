import type { Answer } from "@fabula/contracts/reader/companion";
import { entryAt, type Outline } from "@fabula/contracts/reader/outline";
import type { TextRange } from "@fabula/contracts/reader/text";
import { Button } from "@fabula/ui/primitives/button";

const keyOf = ({ section, start, end }: TextRange) =>
  `${section}.${start}.${end}`;

function toEvidence(answer: Answer) {
  if (answer.status === "insufficient") return [];

  return answer.status === "answered" ? answer.claims : answer.passages;
}

export function AnswerText({
  answer,
  outline,
  onOpen,
}: {
  answer: Answer;
  outline: Outline;
  onOpen: (passage: TextRange) => void;
}) {
  const sources = new Map(
    toEvidence(answer).map((evidence) => [keyOf(evidence.range), evidence]),
  );
  const numbers = [...sources.keys()];
  const claims = answer.status === "answered" ? answer.claims : [];

  if (sources.size === 0) return null;

  return (
    <>
      {claims.map(({ text, range }) =>
        text === null ? null : (
          <p key={`${keyOf(range)} ${text}`}>
            {text}{" "}
            <Button variant="link" size="xs" onClick={() => onOpen(range)}>
              Source {numbers.indexOf(keyOf(range)) + 1}
            </Button>
          </p>
        ),
      )}
      <ol className="flex list-decimal flex-col gap-2 pl-5">
        {[...sources].map(([key, { range, quote }]) => (
          <li key={key}>
            <Button variant="link" size="xs" onClick={() => onOpen(range)}>
              {entryAt(outline, {
                section: range.section,
                offset: range.start,
              })?.title ?? "Open passage"}
            </Button>
            <blockquote
              lang={outline.language}
              className="border-l-2 border-primary/40 pl-3 text-xs text-muted-foreground"
            >
              {quote}
            </blockquote>
          </li>
        ))}
      </ol>
    </>
  );
}
