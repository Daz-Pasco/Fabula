import type {
  Question,
  ReadingModeName,
} from "@fabula/contracts/reader/companion";
import type { TextRange } from "@fabula/contracts/reader/text";

export interface QuestionDraft {
  mode: ReadingModeName;
  question: string;
  style: string;
  protect: boolean;
}

export interface WrittenDraft extends Omit<QuestionDraft, "protect"> {
  protect: boolean | null;
}

export const emptyDraft: WrittenDraft = {
  mode: "spoiler-free",
  question: "",
  style: "",
  protect: null,
};

export function toQuestion(
  { mode, question, style, protect }: QuestionDraft,
  selection: TextRange | null,
): Omit<Question, "action" | "readTo"> {
  return {
    mode,
    question: question.trim(),
    protect: mode === "spoiler-free" || protect,
    ...(mode === "custom" && { style: style.trim() }),
    ...(mode === "passage" && selection && { selection }),
  };
}
