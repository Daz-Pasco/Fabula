import { openArchive } from "./archive";
import { UnreadableEpub } from "./errors";
import { readPackage } from "./package";

export function readCover(epub: Buffer) {
  const archive = openArchive(epub);
  const { cover } = readPackage(archive);

  if (!cover) throw new UnreadableEpub("The package has no cover-image");

  return archive.read(cover);
}
