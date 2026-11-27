import type { AssistantRun } from "@fabula/contracts/assistant";
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollToEnd,
  ScrollAreaViewport,
} from "@fabula/ui/primitives/scroll-area";
import { buttonVariants } from "@fabula/ui/variants/button";
import { ArrowDown } from "lucide-react";
import {
  selectedBooks,
  selectionNotice,
} from "../recommendations/selection-text";
import { EarlierMessages } from "./earlier-messages";
import { Exchange } from "./exchange";
import { runFailureText } from "./failure-text";
import { groupByDay } from "./group-by-day";
import { Starters } from "./starters";
import type { Chat } from "./use-chat";
import { useSteadyView } from "./use-steady-view";

function announce({
  output,
  failure,
  recommendations,
  proposals,
}: AssistantRun) {
  return [
    ...recommendations.map(
      ({ selection }) =>
        selectionNotice(selection) ??
        `Recommended books: ${selectedBooks(selection).length}.`,
    ),
    output,
    failure && runFailureText[failure],
    proposals.some(({ state }) => state === "proposed") &&
      "Changes need your approval.",
  ]
    .filter(Boolean)
    .join(" ");
}

const nearTop = 200;

export function Transcript({
  chat,
  isOpen,
  onOpenBook,
}: {
  chat: Chat;
  isOpen: boolean;
  onOpenBook: () => void;
}) {
  const { runs, messages, ended } = chat;
  const { viewport, remember } = useSteadyView(runs[0]?.id);

  const canLoad = isOpen && !messages.isFetching && !chat.isBusy;

  function loadEarlier() {
    remember();
    void messages.fetchNextPage();
  }

  return (
    <ScrollArea
      stickToEnd
      controller={chat.scroll}
      className="relative min-h-0 flex-1 mask-t-from-[calc(100%-1.25rem)] mask-b-from-[calc(100%-1.25rem)]"
    >
      <div role="status" className="sr-only">
        {ended ? announce(ended) : null}
      </div>
      <ScrollAreaViewport
        ref={viewport}
        onScroll={({ currentTarget }) => {
          remember();

          if (
            canLoad &&
            messages.hasNextPage &&
            !messages.isFetchNextPageError &&
            currentTarget.scrollTop < nearTop
          ) {
            loadEarlier();
          }
        }}
      >
        <ScrollAreaContent className="flex min-h-full flex-col px-5 py-5">
          {messages.hasNextPage ? (
            <EarlierMessages
              isLoading={messages.isFetchingNextPage}
              isFailed={messages.isFetchNextPageError}
              isDisabled={!canLoad}
              onLoad={loadEarlier}
            />
          ) : null}
          {runs.length ? (
            groupByDay(runs).map(({ day, runs }) => (
              <section key={day} className="mb-6 last:mb-0">
                <h3 className="mb-4 text-center text-xs font-medium text-muted-foreground">
                  {day}
                </h3>
                {runs.map((run) => (
                  <Exchange
                    key={run.id}
                    run={run}
                    isUnconfirmed={messages.isRefetchError}
                    canDecide={chat.canDecide}
                    onOpenBook={onOpenBook}
                    onDecide={chat.decide}
                  />
                ))}
              </section>
            ))
          ) : chat.isLoaded ? (
            <Starters isDisabled={!chat.canAsk} onChoose={chat.send} />
          ) : (
            <p className="py-4 text-sm text-muted-foreground">
              {messages.isError
                ? "Could not load messages."
                : "Loading messages…"}
            </p>
          )}
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollToEnd
        aria-label="Scroll to latest message"
        className={buttonVariants({
          variant: "outline",
          size: "xs",
          className:
            "absolute bottom-2.5 left-1/2 z-10 -translate-x-1/2 rounded-full transition-[opacity,scale,visibility] duration-200 ease-glide not-data-visible:invisible not-data-visible:scale-95 not-data-visible:opacity-0",
        })}
      >
        <ArrowDown aria-hidden="true" />
        Latest
      </ScrollAreaScrollToEnd>
    </ScrollArea>
  );
}
