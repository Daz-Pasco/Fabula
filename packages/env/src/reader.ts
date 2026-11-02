import { isAbsolute, join } from "node:path";
import { z } from "zod";
import { environmentReader } from "./read";

export const getReaderEnvironment = environmentReader(
  z.object({
    FABULA_READER_ROOT: z.string().refine(isAbsolute),
    FABULA_SPEECH_URL: z
      .union([z.literal(""), z.url({ protocol: /^https?$/ })])
      .optional(),
  }),
);

export function textFolder(textId: string) {
  return join(getReaderEnvironment().FABULA_READER_ROOT, textId);
}

export function originalsFolder() {
  return join(getReaderEnvironment().FABULA_READER_ROOT, "originals");
}

export function originalFile(documentId: string) {
  return join(originalsFolder(), documentId);
}

export function isUploadFolder(name: string) {
  return /^orpc-upload-[A-Za-z0-9]{6}$/.test(name);
}

export function textFiles(folder: string) {
  return {
    sections: join(folder, "sections"),
    images: join(folder, "images"),
    section: (index: number) => join(folder, "sections", `${index}.html`),
    image: (name: string) => join(folder, "images", name),
  };
}

export function coverFile(editionId: string, width: number) {
  return join(
    getReaderEnvironment().FABULA_READER_ROOT,
    "covers",
    `${editionId}-${width}.webp`,
  );
}
