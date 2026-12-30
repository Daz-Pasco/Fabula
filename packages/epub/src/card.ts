import { openArchive } from "./archive";
import { UnreadableEpub } from "./errors";
import { readPackage } from "./package";

export function readCard(epub: Buffer) {
  const archive = openArchive(epub);
  const { title, authors, cover } = readPackage(archive);

  function readCoverImage() {
    if (!cover) return null;

    try {
      return archive.read(cover);
    } catch (error) {
      if (error instanceof UnreadableEpub) return null;
      throw error;
    }
  }

  return { title, authors, cover: readCoverImage() };
}
