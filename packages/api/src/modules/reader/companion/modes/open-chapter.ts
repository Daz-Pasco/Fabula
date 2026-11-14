import type { TextPoint } from "@fabula/contracts/reader/text";
import { comparableText } from "../../match-words";
import type { Passage } from "../collect-passages";
import { latestPassages } from "./pick-passages";

const names =
  "chapters?|sections?|part|pages?|scenes?|acts?|letters?|poems?|capitol[oi]|sezion[ei]|part[ei]|pagin[ae]|scen[ae]|att[oi]|letter[ae]|poesi[ae]|canto";
const thisChapter = new RegExp(
  String.raw`\b(?:(?:this|these|current|open|quest[oaei])\s+|quest')(?:${names})\b|\b(?:${names})\s+(?:apert[oa]|attual[ei]|corrent[ei])\b|\b(?:the chapter|(?:il|del|nel|al|sul) capitolo)(?=\s*(?:[^\p{L}\p{N}\s]|$))`,
  "u",
);

export const isAboutOpenChapter = (question: string) =>
  thisChapter.test(comparableText(question).toLowerCase());

export function openChapter(passages: readonly Passage[], at: TextPoint) {
  const chapter = passages.filter(({ range }) => range.section === at.section);

  return [...latestPassages(chapter, at), ...chapter];
}
