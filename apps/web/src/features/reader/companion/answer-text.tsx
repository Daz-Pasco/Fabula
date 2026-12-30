import type { Answer } from "@fabula/contracts/reader/companion";
import { entryAt, type Outline } from "@fabula/contracts/reader/outline";
import type { TextRange } from "@fabula/contracts/reader/text";
import { Button } from "@fabula/ui/primitives/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@fabula/ui/primitives/collapsible";
import { buttonVariants } from "@fabula/ui/variants/button";
import { ChevronDown } from "lucide-react";

const keyOf = ({ section, start, end }: TextRange) =>
  `${section}.${start}.${end}`;

export function AnswerText({
  answer,
  outline,
  onOpen,
}: {
  answer: Answer;
  outline: Outline;
  onOpen: (passage: TextRange) => void;
}) {
  if (answer.status === "insufficient") return null;

  const isAnswered = answer.status === "answered";
  const claims = isAnswered ? answer.claims : [];
  const evidence = isAnswered ? answer.claims : answer.passages;
  const sources = new Map(evidence.map((one) => [keyOf(one.range), one]));
  const numbers = [...sources.keys()];
  const noun = isAnswered ? "source" : "passage";

  return (
    <>
      {claims.length ? (
        <ul className="list-disc space-y-1.5 pl-4.5 leading-relaxed marker:text-muted-foreground has-[>:only-child]:list-none has-[>:only-child]:pl-0">
          {claims.map(({ text, range }) => {
            const number = numbers.indexOf(keyOf(range)) + 1;

            return (
              <li
                key={`${keyOf(range)} ${text}`}
                className="pl-0.5 wrap-anywhere"
              >
                {text}
                {"\u00a0"}
                <Button
                  variant="secondary"
                  size="xs"
                  aria-label={`Open source ${number}`}
                  className="inline h-auto border-0 px-1.5 py-0.5 text-2xs text-muted-foreground tabular-nums"
                  onClick={() => onOpen(range)}
                >
                  {number}
                </Button>
              </li>
            );
          })}
        </ul>
      ) : null}
      <Collapsible>
        <CollapsibleTrigger
          className={buttonVariants({
            variant: "muted",
            size: "xs",
            className: "group/sources",
          })}
        >
          <span className="tabular-nums">
            {sources.size} {noun}
            {sources.size === 1 ? "" : "s"}
          </span>
          <ChevronDown
            aria-hidden="true"
            className="transition-transform duration-250 ease-glide group-data-open/sources:rotate-180"
          />
        </CollapsibleTrigger>
        <CollapsiblePanel>
          <div className="pt-2">
            <ol className="flex list-decimal flex-col gap-2 pl-5">
              {[...sources].map(([key, { range, quote }]) => (
                <li key={key}>
                  <Button
                    variant="link"
                    size="xs"
                    onClick={() => onOpen(range)}
                  >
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
          </div>
        </CollapsiblePanel>
      </Collapsible>
    </>
  );
}
