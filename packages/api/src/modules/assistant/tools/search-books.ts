import { discoveryInput } from "@fabula/contracts/catalog";
import { NotFoundError } from "../../../platform/failures";
import { discoverWorks, findGenre } from "../../catalog";
import { defineTool } from "./define-tool";
import { describeBook, listSize } from "./shared";

export const searchBooks = defineTool({
  name: "searchBooks",
  description:
    "Search the book catalog. Use the returned identifiers for details and additions.",
  input: discoveryInput.extend({ pageSize: listSize }),
  prepare: async (_run, input) => input,
  apply: async (transaction, _run, input) => {
    const genre = await findGenre(transaction, input.genre);
    if (genre === undefined) throw new NotFoundError();

    const { items, total } = await discoverWorks(transaction, {
      ...input,
      genre,
    });

    return { total, items: items.map(describeBook) };
  },
});
