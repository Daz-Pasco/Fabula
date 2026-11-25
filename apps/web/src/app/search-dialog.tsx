import {
  Spotlight,
  SpotlightDialog,
  SpotlightGroup,
  SpotlightItem,
} from "@fabula/ui/components/spotlight";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Compass, RotateCcw } from "lucide-react";
import { useState } from "react";
import { coverImage } from "../shared/books/cover-image";
import { typingPause } from "../shared/typing-pause";
import { useApp } from "./context";
import { NAV_ITEMS, SETTINGS_ITEM } from "./navigation";

const pages = [...NAV_ITEMS, SETTINGS_ITEM];

export function SearchDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <SpotlightDialog title="Search Fabula" open={open} onClose={onClose}>
      <Search onDone={onClose} />
    </SpotlightDialog>
  );
}

function Search({ onDone }: { onDone: () => void }) {
  const { orpc } = useApp();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const query = text.trim();
  const books = useQuery({
    queryKey: ["search", query],
    queryFn: async ({ signal }) => {
      await typingPause(signal);
      return orpc.catalog.discover.call({ query, pageSize: 6 }, { signal });
    },
    enabled: query !== "",
    placeholderData: keepPreviousData,
  });
  const isOutdated = books.isPlaceholderData && books.isPaused;
  const found = query && !isOutdated ? books.data : undefined;
  const pagesFound = pages.filter(({ label }) =>
    label.toLowerCase().includes(query.toLowerCase()),
  );

  function leave(go: () => Promise<void>) {
    void go();
    onDone();
  }

  function describeProblem() {
    if (books.isPaused && !found) {
      return "You are offline. Search needs a connection.";
    }

    return books.isLoadingError ? "Search is unavailable right now." : null;
  }

  const problem = describeProblem();

  return (
    <Spotlight
      placeholder="Search books, authors or pages"
      query={text}
      onQueryChange={setText}
      filter={false}
      status={books.isFetching ? "loading" : problem ? "error" : "idle"}
      notice={problem}
      empty={
        problem
          ? null
          : books.isFetching
            ? "Searching…"
            : `Nothing matches “${query}”.`
      }
    >
      {found?.items.length ? (
        <SpotlightGroup label="Books">
          {found.items.map((work) => (
            <SpotlightItem
              key={work.id}
              value={work.id}
              title={work.title}
              detail={work.authors.join(", ")}
              media={
                <img
                  {...coverImage(work.coverUrl, "small")}
                  alt=""
                  className="aspect-2/3 w-full rounded-sm object-cover"
                />
              }
              disabled={books.isPlaceholderData}
              onSelect={() =>
                leave(() =>
                  navigate({
                    to: "/works/$workId",
                    params: { workId: work.id },
                  }),
                )
              }
            />
          ))}
          {found.total > found.items.length ? (
            <SpotlightItem
              value="all-books"
              title={`See all ${found.total} books in Explore`}
              media={<Compass />}
              disabled={books.isPlaceholderData}
              onSelect={() =>
                leave(() => navigate({ to: "/explore", search: { query } }))
              }
            />
          ) : null}
        </SpotlightGroup>
      ) : null}
      {pagesFound.length ? (
        <SpotlightGroup label="Pages" columns={2}>
          {pagesFound.map(({ to, label, icon: Icon }) => (
            <SpotlightItem
              key={to}
              value={to}
              title={label}
              media={<Icon />}
              onSelect={() => leave(() => navigate({ to }))}
            />
          ))}
        </SpotlightGroup>
      ) : null}
      {books.isLoadingError ? (
        <SpotlightItem
          value="retry-search"
          title="Try again"
          media={<RotateCcw />}
          onSelect={() => void books.refetch()}
        />
      ) : null}
    </Spotlight>
  );
}
