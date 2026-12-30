import type { AssistantSettings } from "@fabula/contracts/assistant/settings";
import { DotFace } from "@fabula/ui/components/dot-face";

const samples: Record<AssistantSettings["tone"], string> = {
  friendly:
    "I think you would love this one. Shall we start with something short?",
  direct: "Three books fit. The first one is the shortest.",
  literary: "Some books wait for the right evening. This may be yours.",
  playful: "Plot twist: your next favorite book is 180 pages long 📚",
};

export function AssistantPreview({
  settings,
}: {
  settings: AssistantSettings;
}) {
  const { color, face, name, tone } = settings;

  return (
    <div className="flex items-center gap-4 p-4 sm:px-5 sm:py-6">
      <DotFace color={color} face={face} className="size-16 shrink-0" />
      <div className="min-w-0">
        <p className="truncate text-label">{name.trim() || "\u00a0"}</p>
        <p
          key={tone}
          className="animate-focus-in text-sm text-muted-foreground"
        >
          {samples[tone]}
        </p>
      </div>
    </div>
  );
}
