const books = ["bg-primary", "bg-current/25", "bg-current/15", "bg-current/30"];

export function PagePreview({ scheme }: { scheme: "light" | "dark" }) {
  return (
    <span
      aria-hidden="true"
      data-color-scheme={scheme}
      className="flex h-40 gap-4 overflow-hidden rounded-lg border border-border bg-background p-4 text-foreground"
    >
      <span className="flex w-4 flex-col items-center gap-2 self-center rounded-full bg-card py-2 ring-1 ring-border">
        <span className="size-1.5 rounded-full bg-primary" />
        <span className="size-1.5 rounded-full bg-current/25" />
        <span className="size-1.5 rounded-full bg-current/25" />
        <span className="size-1.5 rounded-full bg-current/25" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-3">
        <span className="h-2 w-2/5 rounded-full bg-current/70" />
        <span className="h-1.5 w-3/5 rounded-full bg-current/20" />
        <span className="flex gap-2 pt-1">
          {books.map((tone) => (
            <span key={tone} className={`h-15 w-10 rounded-sm ${tone}`} />
          ))}
        </span>
      </span>
    </span>
  );
}
