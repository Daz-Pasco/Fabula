import { imageSize } from "image-size";
import type { Archive } from "./archive";
import { UnreadableEpub } from "./errors";

export interface PreparedImage {
  name: string;
  width: number;
  height: number;
  bytes: Buffer;
}

function readImage(archive: Archive, path: string) {
  try {
    return archive.read(path);
  } catch (error) {
    if (error instanceof UnreadableEpub) return;
    throw error;
  }
}

function measure(bytes: Buffer) {
  try {
    return imageSize(bytes);
  } catch {
    return;
  }
}

export type ImageCollection = ReturnType<typeof collectImages>;

export function collectImages(archive: Archive) {
  const images = new Map<string, PreparedImage>();

  return {
    add(path: string) {
      const known = images.get(path);

      if (known) return known;

      const bytes = readImage(archive, path);
      const size = bytes && measure(bytes);

      if (!size || (size.type !== "png" && size.type !== "jpg")) return;

      const { width, height, type } = size;
      const image = { name: `${images.size}.${type}`, width, height, bytes };

      images.set(path, image);

      return image;
    },
    all: () => [...images.values()],
  };
}
