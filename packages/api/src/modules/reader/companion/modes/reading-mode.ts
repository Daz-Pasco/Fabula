import type { Question } from "@fabula/contracts/reader/companion";
import type { Passage } from "../collect-passages";

export interface Material {
  question: Question;
  passages: readonly Passage[];
  found: readonly Passage[];
}

export interface ReadingMode {
  instructions: string;
  choose: (material: Material) => Passage[];
}
