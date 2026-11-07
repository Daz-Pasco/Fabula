import { coverWidth } from "@fabula/contracts/catalog";
import { openCover, openEpub } from "../modules/catalog";
import { handlePrivateFile } from "./private-file";

export function handleEpub(request: Request, editionId: string) {
  return handlePrivateFile(request, {
    name: "editions.epub",
    open: (transaction) => openEpub(transaction, editionId),
    disposition: "attachment",
  });
}

export function handleCover(
  request: Request,
  { editionId, width }: { editionId: string; width: string },
) {
  return handlePrivateFile(request, {
    name: "editions.cover",
    open: async (transaction) => {
      const { data: known } = coverWidth.safeParse(Number(width));

      return known ? openCover(transaction, editionId, known) : null;
    },
    disposition: "inline",
  });
}
