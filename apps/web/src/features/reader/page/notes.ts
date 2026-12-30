import { editorialParts } from "@fabula/contracts/reader/text";
import { hasWordsOutside, offsetOf, wordElementAt } from "./text-map";

const typed = (types: string[]) =>
  types.map((type) => `[data-type~="${type}"]`).join();

const kinds = ["endnote", "rearnote", "footnote"];
const groups = typed(kinds.map((kind) => `${kind}s`));
const notes = `${groups}, ${typed(kinds)}`;

export const extras = `${notes}, ${typed(["loi", ...editorialParts])}`;

export const notesStart = "[data-notes-start]";

export function markNotes(section: Element) {
  const all = [...section.querySelectorAll(notes)];
  if (!all.length) return;

  const words = document.createTreeWalker(
    section,
    NodeFilter.SHOW_TEXT,
    (node) =>
      /\S/.test(node.textContent ?? "") && !node.parentElement?.closest(extras)
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_SKIP,
  );
  const end = words.lastChild();
  if (!end) return;

  const closing = all.find(
    (note) =>
      isBefore(end, note) && getComputedStyle(note).display !== "inline",
  );

  for (const note of all) {
    note.toggleAttribute(
      "data-notes-start",
      note === closing || note.matches(groups),
    );
  }
}

function isBefore(node: Node, other: Node) {
  return Boolean(
    node.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
}

export function startOfNotes(text: Element, offset: number) {
  const word = wordElementAt(text, offset);

  if (!word?.closest(notes)) return;

  const start = [...text.querySelectorAll(notesStart)].findLast(
    (candidate) => candidate.contains(word) || isBefore(candidate, word),
  );

  return start &&
    hasWordsOutside(text, extras, offsetOf(text, start, 0), offset)
    ? undefined
    : start;
}
