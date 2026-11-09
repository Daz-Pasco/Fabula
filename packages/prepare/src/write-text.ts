import { createHash } from "node:crypto";
import {
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { textFiles, textFolder } from "@fabula/env/reader";
import type { PreparedText } from "@fabula/epub/prepare";

export interface TextDigests {
  digest: string;
  textDigest: string;
}

function sha256(parts: Iterable<string | Uint8Array>) {
  const hash = createHash("sha256");

  for (const part of parts) hash.update(part);

  return hash.digest("hex");
}

export async function writeWhole(path: string, file: Buffer) {
  const partial = `${path}.part`;

  await writeFile(partial, file, { flush: true });
  await rename(partial, path);
}

async function leaveFile(path: string, content: Buffer) {
  const stored = await readFile(path).catch(() => null);

  if (!stored?.equals(content)) await writeWhole(path, content);
}

export async function writeText(
  textId: string,
  text: PreparedText,
): Promise<TextDigests> {
  const digest = sha256([
    JSON.stringify(text.outline),
    ...text.sections.map(({ html }) => html),
    ...text.images.map(({ bytes }) => bytes),
  ]);
  const files = textFiles(join(textFolder(textId), digest));

  await mkdir(files.sections, { recursive: true });
  await mkdir(files.images, { recursive: true });

  for (const [index, { html }] of text.sections.entries()) {
    await leaveFile(files.section(index), Buffer.from(html));
  }
  for (const { name, bytes } of text.images) {
    await leaveFile(files.image(name), bytes);
  }

  return {
    digest,
    textDigest: sha256([
      JSON.stringify(text.outline.sections),
      ...text.sections.map((section) => section.text),
    ]),
  };
}

export async function removeOtherVersions(textId: string, digest: string) {
  const parent = textFolder(textId);

  for (const name of await readdir(parent)) {
    if (name !== digest) await rm(join(parent, name), { recursive: true });
  }
}
