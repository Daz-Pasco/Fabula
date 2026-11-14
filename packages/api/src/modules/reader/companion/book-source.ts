import type { ReadableText } from "@fabula/contracts/reader";
import { editorialParts } from "@fabula/contracts/reader/text";
import { Parser } from "htmlparser2";
import { readSectionFile } from "../text-store";
import { omitted, type PassageSource } from "./collect-passages";

const typesOf = (attributes: Record<string, string>) =>
  attributes["data-type"]?.split(/\s+/) ?? [];

function sectionText(html: string) {
  const noteStarts = new Set<number>();
  let text = "";
  let note: number | undefined;
  let leftOut = 0;

  const parser = new Parser({
    ontext(part) {
      text += leftOut > 0 ? omitted.repeat(part.length) : part;
      if (note !== undefined && !/^\d+$/.test(part)) note = undefined;
    },
    onopentag(name, attributes) {
      const types = typesOf(attributes);

      if (leftOut > 0 || types.some((type) => editorialParts.has(type))) {
        leftOut += 1;
      }
      if (name === "a" && types.includes("noteref")) note = text.length;
    },
    onclosetag(name) {
      if (leftOut > 0) leftOut -= 1;
      if (name !== "a" || note === undefined) return;

      if (note < text.length) noteStarts.add(note);
      note = undefined;
    },
  });

  parser.end(html);
  return { text, noteStarts };
}

export function bookSource(text: ReadableText): PassageSource {
  return {
    sections: text.outline.sections,
    readText: async (section) =>
      sectionText(await readSectionFile(text, section)),
  };
}
