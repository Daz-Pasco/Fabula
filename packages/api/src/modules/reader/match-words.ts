const hidden = String.raw`\u00AD\u200B\u2060\uFE0E\uFEFF`;
const accents = String.raw`\u0300-\u0344\u0346-\u036F`;

export const unseen = `[${hidden}${accents}]*`;

const everyUnseen = new RegExp(`[${hidden}${accents}]`, "g");

export function plainText(text: string) {
  return text
    .replace(/(?!\uFEFF)\s/g, " ")
    .replace(/[‘’ʼ′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[‐‑‒–—―]/g, "-")
    .replace(/[\u00C0-\u03FF\u1E00-\u1FFF]/g, (letter) =>
      letter.normalize("NFD").charAt(0),
    );
}

export const comparableText = (words: string) =>
  plainText(words.normalize("NFC").replace(everyUnseen, ""));

const ellipsis = String.raw`(?:…|\.{3})`;
const space = `(?:${unseen} [ ${hidden}]*(?:[${accents}]${unseen})?|[${accents}]*[${hidden}]${unseen})`;

function toPattern(character: string, index: number, words: string[]) {
  if (character === " ") return space;
  if (index === 0) {
    return character === "…" ? ` ?${ellipsis}` : RegExp.escape(character);
  }
  if (character === "…") return `${unseen}(?: ${unseen})?${ellipsis}`;

  const letter = RegExp.escape(character);

  return words[index - 1] === " " ? letter : unseen + letter;
}

export function wordsPattern(query: string) {
  const words = comparableText(query)
    .trim()
    .replace(/ +/g, " ")
    .replace(/ ?(?:…|\.{3})/g, "…");

  if (!words) return null;

  const pattern = [...words].map(toPattern).join("");

  return new RegExp(`${pattern}[${accents}]*`, "giu");
}
