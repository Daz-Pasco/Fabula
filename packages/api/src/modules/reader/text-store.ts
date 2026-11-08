import { openAsBlob } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import type { ReadableText } from "@fabula/contracts/reader";
import { textFiles, textFolder } from "@fabula/env/reader";
import { Parser } from "htmlparser2";

type KnownText = Pick<ReadableText, "id" | "digest">;

const filesOf = ({ id, digest }: KnownText) =>
  textFiles(join(textFolder(id), digest));

export function readSectionFile(text: KnownText, section: number) {
  return readFile(filesOf(text).section(section), "utf8");
}

function textContent(html: string) {
  const parts: string[] = [];
  const parser = new Parser({ ontext: (part) => parts.push(part) });

  parser.end(html);

  return parts.join("");
}

export async function readSectionText(text: KnownText, section: number) {
  return textContent(await readSectionFile(text, section));
}

const imageName = /^\d+\.(?<format>png|jpg)$/;
const imageTypes = { png: "image/png", jpg: "image/jpeg" };

export async function openImageFile(text: KnownText, name: string) {
  const format = imageName.exec(name)?.groups?.format;

  if (format !== "png" && format !== "jpg") return null;

  const path = filesOf(text).image(name);

  if (!(await stat(path, { throwIfNoEntry: false }))) return null;

  return openAsBlob(path, { type: imageTypes[format] });
}
