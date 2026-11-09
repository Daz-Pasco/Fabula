import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { languageOf } from "@fabula/epub/language";
import type { PreparedText } from "@fabula/epub/prepare";
import {
  getDocument,
  type PDFDocumentProxy,
  VerbosityLevel,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import { UnreadableDocument } from "./errors";
import { readParagraphs } from "./pdf-lines";
import { maxCharacters, prepareParagraphs } from "./plain-text";

const maxPages = 3_000;

const library = dirname(
  createRequire(import.meta.url).resolve("pdfjs-dist/package.json"),
);
const folder = (name: string) => `${join(library, name)}/`;

async function readPages([strict, document]: [
  PDFDocumentProxy,
  PDFDocumentProxy,
]) {
  const { numPages } = document;

  if (numPages > maxPages) {
    throw new UnreadableDocument("too-large", "The PDF has too many pages");
  }

  const paragraphs: string[] = [];
  const pages: { number: number; paragraph: number }[] = [];
  let language = "und";
  let characters = 0;

  for (let number = 1; number <= numPages; number += 1) {
    const checked = await strict.getPage(number);

    await checked.getTextContent();
    checked.cleanup();

    const page = await document.getPage(number);
    const content = await page.getTextContent();
    const found = readParagraphs(content);

    page.cleanup();
    language = languageOf(content.lang);
    characters += found.reduce((total, { length }) => total + length, 0);

    if (characters > maxCharacters) {
      throw new UnreadableDocument("too-large", "The PDF has too much text");
    }
    if (found.length) pages.push({ number, paragraph: paragraphs.length });

    for (const paragraph of found) paragraphs.push(paragraph);
  }

  return { paragraphs, pages, language };
}

function describeFailure(cause: unknown) {
  if (!(cause instanceof Error)) return cause;

  switch (cause.name) {
    case "PasswordException":
      return new UnreadableDocument("password", "The PDF has a password", {
        cause,
      });
    case "InvalidPDFException":
    case "UnknownErrorException":
      return new UnreadableDocument("damaged", "The PDF is damaged", { cause });
    default:
      return cause;
  }
}

const open = (file: Buffer, stopAtErrors: boolean) =>
  getDocument({
    data: Uint8Array.from(file),
    cMapUrl: folder("cmaps"),
    standardFontDataUrl: folder("standard_fonts"),
    verbosity: VerbosityLevel.ERRORS,
    stopAtErrors,
  });

export async function preparePdf(file: Buffer): Promise<PreparedText> {
  const strict = open(file, true);
  const lenient = open(file, false);

  try {
    const { paragraphs, pages, language } = await readPages(
      await Promise.all([strict.promise, lenient.promise]),
    );

    return prepareParagraphs(paragraphs, (starts) => ({
      language,
      contents: pages.flatMap(({ number, paragraph }) => {
        const at = starts[paragraph];

        return at ? [{ title: `Page ${number}`, at }] : [];
      }),
    }));
  } catch (cause) {
    throw describeFailure(cause);
  } finally {
    await Promise.all([strict.destroy(), lenient.destroy()]);
  }
}
