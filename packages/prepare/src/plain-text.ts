import { toUSVString } from "node:util";
import type { Outline } from "@fabula/contracts/reader/outline";
import type { TextPoint } from "@fabula/contracts/reader/text";
import type { PreparedText } from "@fabula/epub/prepare";
import { UnreadableDocument } from "./errors";

const sectionLength = 20_000;
export const maxCharacters = 10_000_000;

const segmenter = new Intl.Segmenter();

export function cleanLine(line: string) {
  return toUSVString(line)
    .replace(/[^\P{Cc}\t]/gu, "")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function endOfPiece(text: string) {
  const space =
    text.lastIndexOf("\n", sectionLength) > 0
      ? text.lastIndexOf("\n", sectionLength)
      : text.lastIndexOf(" ", sectionLength);

  if (space > 0) return space;

  const around = segmenter.segment(text.slice(0, sectionLength + 100));

  return around.containing(sectionLength)?.index || sectionLength;
}

function* pieces(paragraph: string) {
  let rest = paragraph;

  while (rest.length > sectionLength) {
    const end = endOfPiece(rest);

    yield rest.slice(0, end);
    rest = rest.slice(end).trimStart();
  }

  if (rest) yield rest;
}

const escapes: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
};

function toHtml(paragraph: string) {
  const text = paragraph.replace(/[&<>]/g, (sign) => escapes[sign] ?? sign);

  return `<p>${text.replaceAll("\n", "<br>\n")}</p>`;
}

export function prepareParagraphs(
  paragraphs: string[],
  describe: (starts: TextPoint[]) => Pick<Outline, "language" | "contents">,
): PreparedText {
  if (!paragraphs.some((paragraph) => /[\p{L}\p{N}]/u.test(paragraph))) {
    throw new UnreadableDocument("no-text", "The file has no text");
  }

  const divided: string[][] = [];
  const starts: TextPoint[] = [];
  let length = sectionLength;

  for (const paragraph of paragraphs) {
    for (const [index, piece] of [...pieces(paragraph)].entries()) {
      if (length + piece.length > sectionLength) {
        divided.push([]);
        length = 0;
      }
      if (index === 0) {
        starts.push({ section: divided.length - 1, offset: length });
      }

      divided.at(-1)?.push(piece);
      length += piece.length + 1;
    }
  }

  const sections = divided.map((section) => ({
    html: `<div>${section.map(toHtml).join("\n")}</div>`,
    text: section.join("\n"),
  }));

  return {
    outline: {
      ...describe(starts),
      start: { section: 0, offset: 0 },
      sections: sections.map(({ text }) => ({ length: text.length })),
    },
    sections,
    images: [],
  };
}
