import type { ReadableText } from "@fabula/contracts/reader";
import type { ReaderSettings } from "@fabula/contracts/reader/settings";
import type { PopoverController } from "@fabula/ui/primitives/popover";
import { cn } from "@fabula/ui/utils/cn";
import { buttonVariants } from "@fabula/ui/variants/button";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Bookmark,
  Headphones,
  Maximize2,
  Minimize2,
  Square,
} from "lucide-react";
import { AppearanceMenu } from "./appearance/appearance-menu";
import { ContentsButton } from "./contents/contents-button";
import { SpeechBar } from "./speech/speech-bar";
import type { useReadAloud } from "./speech/use-read-aloud";
import { ToolbarButton } from "./toolbar-button";
import { useFullscreen } from "./use-fullscreen";

export function ReaderHeader({
  text,
  settings,
  contents,
  isBookmarking,
  speech,
  onListen,
  onSettingsChange,
  onBookmark,
}: {
  text: ReadableText;
  settings: ReaderSettings;
  contents: PopoverController | null;
  isBookmarking: boolean;
  speech: ReturnType<typeof useReadAloud>;
  onListen: () => void;
  onSettingsChange: (settings: ReaderSettings) => void;
  onBookmark: () => void;
}) {
  const fullscreen = useFullscreen();
  const isListening = !!speech.playback;

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 px-2 sm:px-3 md:grid md:grid-cols-[1fr_minmax(0,auto)_1fr]">
      <div className="flex shrink-0 items-center gap-0.5">
        {text.source.kind === "catalog" ? (
          <Link
            to="/works/$workId"
            params={{ workId: text.source.workId }}
            aria-label="Back to the book page"
            className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
          >
            <ArrowLeft aria-hidden="true" />
          </Link>
        ) : (
          <Link
            to="/reader"
            hash="documents"
            aria-label="Back to your documents"
            className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
          >
            <ArrowLeft aria-hidden="true" />
          </Link>
        )}
        {contents ? <ContentsButton controller={contents} /> : null}
      </div>
      <h1
        className={cn(
          "min-w-0 flex-1 truncate text-sm font-medium md:text-center",
          isListening && "max-md:sr-only",
        )}
      >
        {text.title}
        {text.authors.length ? (
          <span className="font-normal text-muted-foreground max-md:sr-only">
            {" "}
            by {text.authors.join(", ")}
          </span>
        ) : null}
      </h1>
      <div className="ml-auto flex min-w-0 items-center justify-end gap-0.5">
        <div
          className={cn(
            "flex min-w-0 items-center rounded-lg",
            isListening && "bg-secondary sm:mr-1",
          )}
        >
          {isListening ? <SpeechBar speech={speech} /> : null}
          <ToolbarButton
            ref={speech.opener}
            label={isListening ? "Stop reading" : "Read aloud"}
            onClick={isListening ? speech.stop : onListen}
          >
            {isListening ? (
              <Square aria-hidden="true" className="fill-current" />
            ) : (
              <Headphones aria-hidden="true" />
            )}
          </ToolbarButton>
        </div>
        <ToolbarButton
          label="Bookmark"
          isDisabled={isBookmarking}
          onClick={onBookmark}
        >
          <Bookmark aria-hidden="true" />
        </ToolbarButton>
        <AppearanceMenu settings={settings} onChange={onSettingsChange} />
        {fullscreen.isSupported ? (
          <ToolbarButton
            label={fullscreen.isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            onClick={fullscreen.toggle}
          >
            {fullscreen.isFullscreen ? (
              <Minimize2 aria-hidden="true" />
            ) : (
              <Maximize2 aria-hidden="true" />
            )}
          </ToolbarButton>
        ) : null}
      </div>
    </header>
  );
}
