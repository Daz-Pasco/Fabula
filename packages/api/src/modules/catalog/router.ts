import { getDatabase, snapshot } from "@fabula/db/connection";
import { protectedProcedures } from "../../platform/procedures";
import { readDetail } from "./detail";
import { discoverWorks, listByGenres } from "./discover";
import { selectGenres } from "./queries";

const { catalog } = protectedProcedures;

export const catalogRouter = {
  genres: catalog.genres.handler(() =>
    getDatabase().transaction(selectGenres, snapshot),
  ),
  discover: catalog.discover.handler(({ input }) =>
    getDatabase().transaction(
      (transaction) => discoverWorks(transaction, input),
      snapshot,
    ),
  ),
  byGenres: catalog.byGenres.handler(({ input }) =>
    getDatabase().transaction(
      (transaction) => listByGenres(transaction, input),
      snapshot,
    ),
  ),
  detail: catalog.detail.handler(async ({ input, errors }) => {
    const detail = await getDatabase().transaction(
      (transaction) => readDetail(transaction, input.id),
      snapshot,
    );

    if (!detail) throw errors.NOT_FOUND();

    return detail;
  }),
};
