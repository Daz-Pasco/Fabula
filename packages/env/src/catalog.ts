import { isAbsolute, join } from "node:path";
import { z } from "zod";
import { environmentReader } from "./read";

export const getCatalogEnvironment = environmentReader(
  z.object({ FABULA_CATALOG_ROOT: z.string().refine(isAbsolute) }),
);

export function catalogFiles(editionId: string) {
  const { FABULA_CATALOG_ROOT: root } = getCatalogEnvironment();

  return {
    epub: join(root, `${editionId}.epub`),
    cover: join(root, `${editionId}.jpg`),
  };
}
