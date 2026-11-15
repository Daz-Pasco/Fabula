import { z } from "zod";
import { NotFoundError } from "../../../platform/failures";
import { readWork } from "../../catalog";
import { defineTool } from "./define-tool";
import { describeBook } from "./shared";

export const getBookDetails = defineTool({
  name: "getBookDetails",
  description: "Read a catalog book by its identifier.",
  input: z.object({ id: z.string().min(1) }),
  prepare: async (_run, input) => input,
  apply: async (transaction, _run, { id }) => {
    const found = await readWork(transaction, id);

    if (!found) throw new NotFoundError();

    return {
      ...describeBook(found.work),
      editions: found.editions.map(({ title, language, pages, publisher }) => ({
        title,
        language,
        pages,
        publisher,
      })),
    };
  },
});
