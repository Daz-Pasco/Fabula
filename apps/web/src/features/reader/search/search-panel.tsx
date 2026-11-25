import type { ReadableText, SearchResult } from "@fabula/contracts/reader";
import { queryLength } from "@fabula/contracts/reader/limits";
import type { TextRange } from "@fabula/contracts/reader/text";
import { Button } from "@fabula/ui/primitives/button";
import { Input } from "@fabula/ui/primitives/input";
import { queryOptions, skipToken, useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useApp } from "../../../app/context";
import type { AppOrpc } from "../../../app/rpc";
import { hasCode } from "../../../shared/rpc-error";
import { MatchList } from "./match-list";

function describeMatches({ matches, isPartial }: SearchResult) {
  if (isPartial) return `Showing the first ${matches.length} matches.`;

  return matches.length === 1
    ? "1 match found."
    : `${matches.length} matches found.`;
}

function searchQuery(
  orpc: AppOrpc,
  { id, digest }: ReadableText,
  query: string | null,
  onOutdated: () => Promise<unknown>,
) {
  const input = { textId: id, digest, query: query ?? "" };

  return queryOptions({
    queryKey: orpc.reader.search.queryKey({ input }),
    queryFn:
      query === null
        ? skipToken
        : async ({ signal }) => {
            try {
              return await orpc.reader.search.call(input, { signal });
            } catch (error) {
              if (hasCode(error, "TEXT_VERSION_CHANGED")) await onOutdated();

              throw error;
            }
          },
    staleTime: "static",
  });
}

export function SearchPanel({
  text,
  children,
  onOpen,
  onOutdated,
}: {
  text: ReadableText;
  children: ReactNode;
  onOpen: (passage: TextRange) => void;
  onOutdated: () => Promise<unknown>;
}) {
  const { orpc } = useApp();
  const [typed, setTyped] = useState("");
  const [query, setQuery] = useState<string | null>(null);
  const search = useQuery(searchQuery(orpc, text, query, onOutdated));

  function run() {
    const words = typed.trim();

    if (words.length < queryLength.min) return;
    if (words === query) void search.refetch();
    else setQuery(words);
  }

  function describeWait() {
    if (search.isPaused) return "You are offline. Search needs a connection.";
    if (search.isFetching) return "Searching…";

    return search.isError ? "Could not search this book. Try again." : null;
  }

  const isSearching = query !== null;
  const wait = !isSearching || search.data ? null : describeWait();

  return (
    <>
      <form
        className="flex shrink-0 gap-1.5 border-b p-2.5"
        onSubmit={(event) => {
          event.preventDefault();
          run();
        }}
      >
        <Input
          type="search"
          aria-label="Search in book"
          value={typed}
          onValueChange={(next) => {
            setTyped(next);
            if (!next.trim()) setQuery(null);
          }}
          placeholder="Search in book…"
          minLength={queryLength.min}
          maxLength={queryLength.max}
        />
        <Button
          type="submit"
          size="icon"
          variant="outline"
          aria-label="Search"
          disabled={search.isFetching}
          focusableWhenDisabled
        >
          <Search aria-hidden="true" />
        </Button>
      </form>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div role="status">
          {wait ? (
            <p className="p-4 text-xs text-muted-foreground">{wait}</p>
          ) : null}
          {search.data?.matches.length === 0 ? (
            <p className="p-4 text-xs text-muted-foreground">
              No matching passages found.
            </p>
          ) : null}
          {search.data?.matches.length ? (
            <p className="sr-only">{describeMatches(search.data)}</p>
          ) : null}
        </div>
        {isSearching ? null : <div className="p-2">{children}</div>}
        {search.data?.matches.length ? (
          <MatchList
            outline={text.outline}
            result={search.data}
            onOpen={onOpen}
          />
        ) : null}
      </div>
    </>
  );
}
