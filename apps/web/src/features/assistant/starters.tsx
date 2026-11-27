import { StarterList } from "@fabula/ui/components/starter-list";

const prompts = [
  "Recommend 3 books based on my interests",
  "Suggest short reads under 250 pages",
  "What books are in my library right now?",
];

export function Starters({
  isDisabled,
  onChoose,
}: {
  isDisabled: boolean;
  onChoose: (prompt: string) => void;
}) {
  return (
    <div className="flex flex-1 flex-col justify-end py-1">
      <h3 className="text-section">What will you read next?</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Ask for recommendations, search the catalog, or update your library and
        interests.
      </p>
      <StarterList
        prompts={prompts}
        isDisabled={isDisabled}
        onChoose={onChoose}
      />
    </div>
  );
}
