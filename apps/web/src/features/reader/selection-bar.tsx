import { Button } from "@fabula/ui/primitives/button";
import { Popover, PopoverContent } from "@fabula/ui/primitives/popover";
import { Separator } from "@fabula/ui/primitives/separator";
import { toast } from "@fabula/ui/primitives/toaster";
import {
  Bookmark,
  Copy,
  MessageCircle,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import type { Passage } from "./page/use-text-selection";
import { ToolbarButton } from "./toolbar-button";

export function SelectionBar({
  passage: { text, lines },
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
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Passage copied");
      onClose();
    } catch {
      toast.error("Could not copy the passage. Try again.");
    }
  }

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
        className="flex w-auto items-center gap-0.5 p-1 select-none"
      >
        <Button
          variant="ghost"
          size="sm"
          disabled={isAsking}
          focusableWhenDisabled
          onClick={onExplain}
        >
          <Sparkles aria-hidden="true" className="text-primary" />
          Explain
        </Button>
        <Button variant="ghost" size="sm" onClick={onAsk}>
          <MessageCircle aria-hidden="true" className="text-primary" />
          Ask
        </Button>
        <Separator
          orientation="vertical"
          className="mx-1 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center"
        />
        <ToolbarButton label="Read selection" onClick={onListen}>
          <Volume2 aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label="Bookmark"
          isDisabled={isBookmarking}
          onClick={onBookmark}
        >
          <Bookmark aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton label="Copy" onClick={copy}>
          <Copy aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton label="Clear selection" onClick={onClose}>
          <X aria-hidden="true" />
        </ToolbarButton>
      </PopoverContent>
    </Popover>
  );
}
