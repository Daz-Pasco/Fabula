import type { TextContent } from "pdfjs-dist/types/src/display/api";
import { cleanLine } from "./plain-text";

interface Line {
  text: string;
  size: number;
  across: number;
  down: number;
}

function readLines({ items }: TextContent) {
  const lines: Line[] = [];
  let open: Line | undefined;

  for (const item of items) {
    if (!("str" in item)) continue;

    if (!open && item.str.trim()) {
      const [a, b, , , x, y]: number[] = item.transform;
      const size = Math.hypot(a ?? 0, b ?? 0);
      const [cos, sin] = [(a ?? 0) / size, (b ?? 0) / size];

      open = {
        text: "",
        size,
        across: (x ?? 0) * cos + (y ?? 0) * sin,
        down: (x ?? 0) * sin - (y ?? 0) * cos,
      };
      lines.push(open);
    }
    if (open) open.text += item.str;
    if (item.hasEOL) open = undefined;
  }

  return lines
    .map((line) => ({ ...line, text: cleanLine(line.text) }))
    .filter(({ text }) => text);
}

function usualGap(lines: Line[]) {
  const gaps = lines
    .map(({ down }, index) => down - (lines[index - 1]?.down ?? down))
    .filter((gap) => gap > 0)
    .sort((a, b) => a - b);

  return gaps[Math.floor(gaps.length / 2)] ?? 0;
}

function startsParagraph(line: Line, previous: Line, gap: number) {
  const down = line.down - previous.down;

  return (
    down < -line.size ||
    down > gap * 1.4 ||
    Math.abs(line.size - previous.size) > 1 ||
    /^[•●▪◦‣]/.test(line.text) ||
    (line.across - previous.across > line.size * 0.8 &&
      /[.!?…:]["'”’»)]*$/.test(previous.text))
  );
}

function joinLines(text: string, next: string) {
  return /\p{L}[-\u00AD]$/u.test(text) && /^\p{Ll}/u.test(next)
    ? text.slice(0, -1) + next
    : `${text} ${next}`;
}

export function readParagraphs(content: TextContent) {
  const lines = readLines(content);
  const gap = usualGap(lines);
  const paragraphs: string[] = [];

  for (const [index, line] of lines.entries()) {
    const previous = lines[index - 1];
    const last = paragraphs.pop();

    if (last === undefined || !previous) paragraphs.push(line.text);
    else if (startsParagraph(line, previous, gap)) {
      paragraphs.push(last, line.text);
    } else paragraphs.push(joinLines(last, line.text));
  }

  return paragraphs;
}
