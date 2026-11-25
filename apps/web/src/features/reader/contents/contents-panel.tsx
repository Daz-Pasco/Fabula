import type { ReadableText } from "@fabula/contracts/reader";
import type { TextPoint, TextRange } from "@fabula/contracts/reader/text";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
} from "@fabula/ui/primitives/popover";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@fabula/ui/primitives/tabs";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useApp } from "../../../app/context";
import { BookmarkList } from "../bookmarks/bookmark-list";
import { bookmarksQuery } from "../reader-queries";
import { SearchPanel } from "../search/search-panel";
import { ContentsList } from "./contents-list";
import type { useContentsPanel } from "./use-contents-panel";

export function ContentsPanel({
  text,
  place,
  panel,
  isUnderHeader,
  onOpenPlace,
  onOpenPassage,
  onOutdated,
}: {
  text: ReadableText;
  place: TextPoint;
  panel: ReturnType<typeof useContentsPanel>;
  isUnderHeader: boolean;
  onOpenPlace: (place: TextPoint) => void;
  onOpenPassage: (passage: TextRange) => void;
  onOutdated: () => Promise<unknown>;
}) {
  const { orpc } = useApp();
  const bookmarks = useQuery(bookmarksQuery(orpc, text.id));
  const [tab, setTab] = useState<string | null>("chapters");

  return (
    <Popover
      controller={panel.controller}
      open={panel.isOpen}
      onOpenChange={panel.change}
    >
      <PopoverContent
        keepMounted
        side={isUnderHeader ? "bottom" : "top"}
        align={isUnderHeader ? "start" : "center"}
        finalFocus={panel.finalFocus}
        className="flex h-[min(44rem,var(--available-height))] w-96 flex-col gap-0 overflow-hidden p-0"
      >
        <PopoverTitle className="sr-only">Contents</PopoverTitle>
        <Tabs
          value={tab}
          onValueChange={setTab}
          className="flex min-h-0 flex-1 flex-col"
        >
          <TabsList aria-label="Contents" className="m-2.5 mb-0 flex">
            <TabsTab value="chapters" className="flex-1">
              Chapters
            </TabsTab>
            <TabsTab value="bookmarks" className="flex-1">
              Bookmarks
              {bookmarks.data?.length ? (
                <span className="font-normal tabular-nums">
                  {bookmarks.data.length}
                </span>
              ) : null}
            </TabsTab>
          </TabsList>
          <TabsPanel
            value="chapters"
            keepMounted
            className="flex min-h-0 flex-1 flex-col"
          >
            <SearchPanel
              text={text}
              onOpen={onOpenPassage}
              onOutdated={onOutdated}
            >
              {panel.isOpen && tab === "chapters" ? (
                <ContentsList
                  outline={text.outline}
                  place={place}
                  onOpen={(next) => {
                    panel.closeForJump();
                    onOpenPlace(next);
                  }}
                />
              ) : null}
            </SearchPanel>
          </TabsPanel>
          <TabsPanel
            value="bookmarks"
            keepMounted
            className="mt-2.5 flex min-h-0 flex-1 flex-col border-t"
          >
            <BookmarkList
              text={text}
              bookmarks={bookmarks.data}
              isFailed={bookmarks.isError}
              isRetrying={bookmarks.isFetching}
              onRetry={() => void bookmarks.refetch()}
              onOpen={onOpenPassage}
            />
          </TabsPanel>
        </Tabs>
      </PopoverContent>
    </Popover>
  );
}
