export function StarterList({
  prompts,
  isDisabled,
  onChoose,
}: {
  prompts: readonly string[];
  isDisabled: boolean;
  onChoose: (prompt: string) => void;
}) {
  return (
    <div className="mt-4 flex flex-col items-start gap-1.5">
      {prompts.map((prompt, index) => (
        <button
          key={prompt}
          type="button"
          disabled={isDisabled}
          onClick={() => onChoose(prompt)}
          className="animate-fade-up rounded-xl bg-muted px-3 py-2 text-left text-sm text-foreground transition-colors outline-none enabled:hover:bg-secondary-hover disabled:text-muted-foreground focus-visible:ring-3 focus-visible:ring-focus"
          style={{ animationDelay: `${index * 70}ms` }}
        >
          {prompt}
        </button>
      ))}
    </div>
  );
}
