import { coverWidths } from "@fabula/contracts/catalog";

const displayed = {
  small: "48px",
  card: "(min-width: 48rem) 224px, 168px",
};

export type CoverSize = keyof typeof displayed;

export function coverImage(coverUrl: string, size: CoverSize) {
  return {
    sizes: displayed[size],
    srcSet: coverWidths.map((width) => `${coverUrl}/${width} ${width}w`).join(),
    src: `${coverUrl}/${coverWidths[1]}`,
  };
}
