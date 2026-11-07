const CELLS = Array.from({ length: 9 }, (_, index) => {
  const row = Math.floor(index / 3);
  const column = index % 3;
  return { id: `${row}-${column}`, delayMs: (column + Math.abs(row - 1)) * 90 };
});

export function PixelGrid() {
  return (
    <span
      aria-hidden
      className="grid shrink-0 grid-cols-[repeat(3,4px)] gap-[1.5px]"
    >
      {CELLS.map((cell) => (
        <span
          key={cell.id}
          className="size-[4px] animate-pixel-on rounded-[1px] bg-foreground opacity-16"
          style={{ animationDelay: `${cell.delayMs}ms` }}
        />
      ))}
    </span>
  );
}
