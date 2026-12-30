import { noop, type QueryClient } from "@tanstack/react-query";
import type { AppOrpc } from "../../app/rpc";
import { documentsQuery } from "./documents/documents-query";
import { recentBooksQuery } from "./recent-books-query";

const longestWait = 1_000;

export async function loadReadingRoom(
  { orpc, queryClient }: { orpc: AppOrpc; queryClient: QueryClient },
  page: number,
) {
  await Promise.race([
    Promise.all([
      queryClient.query(recentBooksQuery(orpc)).catch(noop),
      queryClient.query(documentsQuery(orpc, page)).catch(noop),
    ]),
    new Promise((resolve) => setTimeout(resolve, longestWait)),
  ]);

  if (import.meta.env.SSR) {
    queryClient.removeQueries({
      queryKey: orpc.reader.key(),
      predicate: ({ state }) => state.status === "pending",
    });
  }
}
