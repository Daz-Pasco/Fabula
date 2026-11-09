import type { PreparedText } from "@fabula/epub/prepare";
import { UnreadableDocument } from "./errors";
import { cleanLine, maxCharacters, prepareParagraphs } from "./plain-text";

function decode(file: Buffer) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(file);
  } catch (cause) {
    throw new UnreadableDocument("encoding", "The file is not UTF-8 text", {
      cause,
    });
  }
}

export function prepareTxt(file: Buffer): PreparedText {
  const text = decode(file);

  if (text.includes("\0")) {
    throw new UnreadableDocument("encoding", "The file is not UTF-8 text");
  }
  if (text.length > maxCharacters) {
    throw new UnreadableDocument("too-large", "The file has too much text");
  }

  const paragraphs = text
    .replaceAll("\f", "\n\n")
    .split(/\r\n|[\r\n\u0085\u2028\u2029]/)
    .map(cleanLine)
    .join("\n")
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return prepareParagraphs(paragraphs, () => ({
    language: "und",
    contents: [],
  }));
}
