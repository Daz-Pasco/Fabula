import { editorialParts } from "@fabula/contracts/reader/text";
import { Parser } from "htmlparser2";

const blocks = new Set(
  "address article aside blockquote caption dd div dl dt figcaption figure footer h1 h2 h3 h4 h5 h6 header hgroup hr li main menu nav ol p pre section table tbody td tfoot th thead tr ul".split(
    " ",
  ),
);

const marks = new Set(["noteref", "backlink", "pagebreak"]);

const unspoken = "\u2060";

export interface Narration {
  text: string;
  edges: ReadonlySet<number>;
}

export function narrate(
  html: string,
  { withCredits }: { withCredits: boolean },
): Narration {
  const edges = new Set<number>();
  let text = "";
  let last = "";
  let isNewLine = false;
  let leftOut = 0;

  const parser = new Parser({
    ontext(part) {
      if (isNewLine && /\S/.test(last) && /^\S/.test(part)) {
        edges.add(text.length);
      }
      const added =
        leftOut > 0 ? unspoken.repeat(part.length) : part.replace(/\s/g, " ");

      isNewLine = false;
      text += added;
      last = added.at(-1) ?? last;
    },
    onopentag(name, attributes) {
      const types = attributes["data-type"]?.split(/\s+/) ?? [];

      if (
        leftOut > 0 ||
        types.some(
          (type) =>
            marks.has(type) || (!withCredits && editorialParts.has(type)),
        )
      ) {
        leftOut += 1;
      }
      if (name === "br") isNewLine = true;
      if (blocks.has(name)) edges.add(text.length);
    },
    onclosetag(name) {
      if (leftOut > 0) leftOut -= 1;
      if (blocks.has(name)) edges.add(text.length);
    },
  });

  parser.end(html);
  return { text, edges: edges.add(text.length) };
}
