import {
  type LibraryListInput,
  libraryListInput,
} from "@fabula/contracts/library";
import { z } from "zod";

const { state, sort, desc, page } = libraryListInput.shape;

export const librarySearchSchema = z.object({
  state: state.catch(null),
  sort: sort.catch("updatedAt"),
  desc: desc.catch(true),
  page: page.catch(1),
  view: z.enum(["grid", "table"]).default("grid").catch("grid"),
});

export type LibrarySearch = z.output<typeof librarySearchSchema>;

export const defaultLibrarySearch = librarySearchSchema.parse({});

export function toListInput({
  state,
  sort,
  desc,
  page,
}: LibrarySearch): LibraryListInput {
  return { state, sort, desc, page, pageSize: 12 };
}

export type ChangeLibrarySearch = (patch: Partial<LibrarySearch>) => void;
