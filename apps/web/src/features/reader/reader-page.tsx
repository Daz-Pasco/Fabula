import type { ReadableText } from "@fabula/contracts/reader";
import type { Position } from "@fabula/contracts/reader/reading";
import type { TextPoint, TextRange } from "@fabula/contracts/reader/text";
import { createPagerController } from "@fabula/ui/primitives/pager";
import { TextSelection } from "@fabula/ui/primitives/text-selection";
import { toast } from "@fabula/ui/primitives/toaster";
import { useMemo, useRef, useState } from "react";
import { useIsDesktop } from "../../shared/use-is-desktop";
import { ReadingPaper } from "./appearance/reading-paper";
import { usePalette } from "./appearance/use-palette";
import { useReaderSettings } from "./appearance/use-reader-settings";
import { useAddBookmark } from "./bookmarks/use-add-bookmark";
import {
  type CompanionHandle,
  ReadingCompanion,
} from "./companion/reading-companion";
import { useCompanion } from "./companion/use-companion";
import { SectionContent } from "./content/section-content";
import { ContentsPanel } from "./contents/contents-panel";
import { useContentsPanel } from "./contents/use-contents-panel";
import { firstWords } from "./page/first-words";
import { focusDestination } from "./page/follow-link";
import { PagedView } from "./page/paged-view";
import { scrollGestures } from "./page/scroll-gestures";
import { ScrolledView } from "./page/scrolled-view";
import { type Passage, useTextSelection } from "./page/use-text-selection";
import { useTurnKeys } from "./page/use-turn-keys";
import { PageNotice } from "./page-notice";
import { useReadTo } from "./position/use-read-to";
import { useReadingPosition } from "./position/use-reading-position";
import { ReaderFooter } from "./reader-footer";
import { ReaderHeader } from "./reader-header";
import { useSectionsAround } from "./reader-queries";
import { SelectionBar } from "./selection-bar";
import { useReadAloud } from "./speech/use-read-aloud";
import { usePlace } from "./use-place";
import { useTextRenewal } from "./use-text-renewal";

export function ReaderPage({
  text,
  saved,
}: {
  text: ReadableText;
  saved: Position | null;
}) {
  const book = useRef<HTMLDivElement>(null);
  const followed = useRef<TextPoint | null>(null);
  const card = useRef<CompanionHandle>(null);
  const [pager] = useState(createPagerController);
  const [highlight, setHighlight] = useState<TextRange | null>(null);
  const contents = useContentsPanel(book);
  const isDesktop = useIsDesktop();
  const { settings, change } = useReaderSettings();
  const paletteOf = usePalette();
  const { renew, isGone } = useTextRenewal(text.id);
  const { opening, move, conflict, isLost, forgetLost } = useReadingPosition(
    text,
    saved,
    renew,
  );
  const {
    passage,
    controller: selection,
    select,
    keepWithin,
  } = useTextSelection();
  const reading = useReadTo(book, text.outline.start);
  const navigation = usePlace(text, opening, renew, (next) => {
    keepWithin(next.section);
    move(next);
  });
  const { place, goTo, arriveAt, leave } = navigation;
  const renewHere = () => renew(place.section);
  const speech = useReadAloud(
    text,
    book,
    navigation,
    renew,
    isGone || isLost || !!conflict,
  );
  const [asked, setAsked] = useState<Passage | null>(null);
  const bookmarking = useAddBookmark(text, renewHere);
  const companion = useCompanion(text, renewHere);
  const loaded = useSectionsAround(text, place.section);
  const View = settings.flow === "scrolled" ? ScrolledView : PagedView;
  const sections = useMemo(
    () =>
      loaded.map(({ index, html }) => ({
        index,
        content: (
          <SectionContent
            html={html}
            imagesUrl={`/api/texts/${text.id}/${text.digest}`}
          />
        ),
      })),
    [loaded, text.id, text.digest],
  );

  function startManualMove() {
    speech.letGo();
    navigation.stay();
  }

  const turn: typeof pager.turn = (direction) => {
    startManualMove();
    pager.turn(direction);
  };
  useTurnKeys(turn);

  function openPlace(next: TextPoint) {
    startManualMove();
    setHighlight(null);
    return goTo(next);
  }

  function openPassage(range: TextRange) {
    startManualMove();
    contents.closeForJump();
    setHighlight(range);
    void goTo({ section: range.section, offset: range.start });
  }

  function letGo() {
    book.current?.focus();
    selection.clear();
  }

  function bookmarkPage() {
    const words = book.current && firstWords(book.current, place.section);

    if (words) bookmarking.add(words);
    else toast.error("This page has no text to bookmark.", { id: "bookmarks" });
  }

  return (
    <div
      {...paletteOf(settings.theme)}
      className="flex h-dvh flex-col bg-background text-foreground"
    >
      <ReaderHeader
        text={text}
        settings={settings}
        contents={isDesktop ? contents.controller : null}
        isBookmarking={bookmarking.isPending}
        speech={speech}
        onListen={() => {
          setHighlight(null);
          selection.clear();
          speech.start();
        }}
        onSettingsChange={change}
        onBookmark={bookmarkPage}
      />
      <div className="relative flex min-h-0 flex-1">
        <ContentsPanel
          text={text}
          place={place}
          panel={contents}
          isUnderHeader={isDesktop}
          onOpenPlace={(next) => void openPlace(next)}
          onOpenPassage={openPassage}
          onOutdated={renewHere}
        />
        <TextSelection
          ref={book}
          render={
            <main
              {...scrollGestures(settings.flow, startManualMove)}
              onScrollCapture={speech.keepMoving}
            />
          }
          tabIndex={-1}
          controller={selection}
          onSelect={select}
          className="relative min-w-0 flex-1 outline-none"
        >
          <ReadingPaper settings={settings} text={text}>
            <View
              key={text.digest}
              pager={pager}
              onTurn={turn}
              sections={sections}
              place={place}
              highlight={
                (speech.isAway && highlight) ||
                (speech.playback?.range ?? highlight)
              }
              isSpread={settings.flow === "spread"}
              typography={`${settings.font} ${settings.fontSize} ${settings.lineHeight}`}
              onMove={(next) => {
                speech.letGo();
                arriveAt(next);
              }}
              onShow={(shown) => {
                reading.show(shown);
                speech.look();
                if (shown !== followed.current || !book.current) return;

                followed.current = null;
                focusDestination(book.current, shown);
              }}
              onFollow={(next) => {
                followed.current = next;
                void openPlace(next);
              }}
              onLeave={(section, direction) => {
                startManualMove();
                leave(section, direction);
              }}
            />
          </ReadingPaper>
          {passage && passage !== asked ? (
            <SelectionBar
              passage={passage}
              isAsking={companion.isPending}
              isBookmarking={bookmarking.isPending}
              onExplain={() => {
                setAsked(passage);
                card.current?.explain();
              }}
              onAsk={() => {
                setAsked(passage);
                card.current?.writeAbout();
              }}
              onBookmark={() => bookmarking.add(passage.range, letGo)}
              onListen={() => {
                const { section, start, end } = passage.range;
                letGo();
                setHighlight(null);
                speech.start({ section, offset: start }, end);
              }}
              onClose={letGo}
            />
          ) : null}
          <PageNotice
            outline={text.outline}
            place={place}
            isGone={isGone}
            conflict={conflict}
            isLost={isLost}
            isAwayFromVoice={speech.isAway}
            onFocusBook={() => book.current?.focus()}
            onGo={openPlace}
            onStay={navigation.stay}
            onForgetLost={forgetLost}
            onRejoinVoice={() => {
              setHighlight(null);
              void speech.rejoin();
            }}
          />
        </TextSelection>
      </div>
      <ReaderFooter
        text={text}
        place={place}
        contents={isDesktop ? null : contents.controller}
        onTurn={turn}
      />
      <ReadingCompanion
        ref={card}
        text={text}
        companion={companion}
        passage={passage}
        readTo={reading.readTo}
        onOpen={openPassage}
      />
    </div>
  );
}
