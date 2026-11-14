import type { Question } from "@fabula/contracts/reader/companion";
import type { Passage } from "../collect-passages";

type Search = (passages: readonly Passage[]) => Promise<Passage[]>;

export interface ReadingMode {
  protects: (question: Question) => boolean;
  scope: "book" | "selection";
  instructions: string;
  find: (
    passages: readonly Passage[],
    question: Question,
    search: Search,
  ) => Promise<readonly Passage[]>;
  choose: (
    found: readonly Passage[],
    passages: readonly Passage[],
    question: Question,
  ) => Passage[];
}
