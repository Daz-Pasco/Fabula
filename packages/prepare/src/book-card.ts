import type {
  BookCard,
  DocumentFormat,
} from "@fabula/contracts/reader/documents";
import { readCard } from "@fabula/epub/card";
import type { PreparedText } from "@fabula/epub/prepare";
import sharp from "sharp";
import { cleanLine } from "./plain-text";

const cardLength = 200;
const coverWidth = 480;
const mostPixels = 40_000_000;

function clean(value: string | undefined) {
  const line = cleanLine((value ?? "").replace(/\s+/g, " "));

  return cleanLine(line.slice(0, cardLength)) || null;
}

async function shrink(cover: Buffer) {
  try {
    return await sharp(cover, { limitInputPixels: mostPixels })
      .resize({ width: coverWidth, withoutEnlargement: true })
      .flatten({ background: "white" })
      .jpeg({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    return null;
  }
}

export async function addBookCard(
  format: DocumentFormat,
  file: Buffer,
  text: PreparedText,
): Promise<{ text: PreparedText; card: BookCard }> {
  if (format !== "epub") {
    return { text, card: { title: null, author: null, cover: null } };
  }

  const { title, authors, cover: original } = readCard(file);
  const cover = original && (await shrink(original));
  const card = { title: clean(title), author: clean(authors.join(", ")) };

  if (!cover) return { text, card: { ...card, cover: null } };

  const { width, height } = cover.info;
  const name = `${text.images.length}.jpg`;
  const image = { name, width, height, bytes: cover.data };

  return {
    text: { ...text, images: [...text.images, image] },
    card: { ...card, cover: name },
  };
}
