import { Button } from "@fabula/ui/primitives/button";
import { Popover, PopoverContent } from "@fabula/ui/primitives/popover";
import { Bookmark, MessageCircle, Sparkles, Volume2 } from "lucide-react";
import type { Passage } from "./page/use-text-selection";

export function SelectionBar({
  passage: { lines },
  isAsking,
  isBookmarking,
  onExplain,
  onAsk,
  onListen,
  onBookmark,
  onClose,
}: {
  passage: Passage;
  isAsking: boolean;
  isBookmarking: boolean;
  onExplain: () => void;
  onAsk: () => void;
  onListen: () => void;
  onBookmark: () => void;
  onClose: () => void;
}) {
  return (
    <Popover
      open
      onOpenChange={(_open, { reason, cancel }) => {
        if (reason === "escape-key") onClose();
        else cancel();
      }}
    >
      <PopoverContent
        aria-label="Selected passage"
        anchor={lines}
        align="center"
        initialFocus="none"
        className="flex w-auto items-center gap-0.5 p-1 select-none max-[24rem]:[&_svg]:hidden"
      >
        <Button
          variant="ghost"
          size="sm"
          disabled={isAsking}
          focusableWhenDisabled
          onClick={onExplain}
        >
          <Sparkles aria-hidden="true" />
          Explain
        </Button>
        <Button variant="ghost" size="sm" onClick={onAsk}>
          <MessageCircle aria-hidden="true" />
          Ask
        </Button>
        <Button variant="ghost" size="sm" onClick={onListen}>
          <Volume2 aria-hidden="true" />
          Listen
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={isBookmarking}
          focusableWhenDisabled
          onClick={onBookmark}
        >
          <Bookmark aria-hidden="true" />
          Bookmark
        </Button>
      </PopoverContent>
    </Popover>
  );
}
