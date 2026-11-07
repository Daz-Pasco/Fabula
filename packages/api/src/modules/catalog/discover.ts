import type {
  CatalogFilter,
  DiscoveryInput,
  GenresInput,
} from "@fabula/contracts/catalog";
import type { Transaction } from "@fabula/db/connection";
import { locatePage, pageRange } from "../../platform/paging";
import {
  type MatchingWork,
  matchingWorks,
  selectEveryMatch,
  selectPage,
  selectTurns,
  worksOfGenres,
} from "./queries";
import { toSummary } from "./summary";

export async function discoverWorks(
  transaction: Transaction,
  { query, genre, maxPages, sort, ...request }: DiscoveryInput,
) {
  const works = matchingWorks(transaction, { query, genre, maxPages });
  const page = locatePage(await transaction.$count(works), request);
  const rows = await selectPage(transaction, works, {
    sort,
    ...pageRange(page),
  });

  return {
    items: rows.map(toListedWork),
    ...page,
  };
}

export async function listByGenres(
  transaction: Transaction,
  { genres, ...request }: GenresInput,
) {
  const works = worksOfGenres(transaction, genres);
  const page = locatePage(await transaction.$count(works), request);
  const rows = await selectTurns(transaction, works, pageRange(page));

  return {
    items: rows.map(({ turn: _turn, place: _place, ...row }) =>
      toListedWork(row),
    ),
    ...page,
  };
}

export async function listMatchingWorks(
  transaction: Transaction,
  filter: CatalogFilter,
) {
  const rows = await selectEveryMatch(
    transaction,
    matchingWorks(transaction, filter),
  );

  return rows.map(toListedWork);
}

function toListedWork({ relevance: _, ...row }: MatchingWork) {
  return toSummary(row);
}
