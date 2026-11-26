import type { ReadableText } from "@fabula/contracts/reader";
import type { ReaderSettings } from "@fabula/contracts/reader/settings";
import type { ReactNode } from "react";

export function ReadingPaper({
  settings: { font, fontSize, lineHeight },
  text: { source, outline },
  children,
}: {
  settings: ReaderSettings;
  text: ReadableText;
  children: ReactNode;
}) {
  return (
    <div
      lang={outline.language}
      data-source={source.kind}
      data-font={font}
      className="reading size-full"
      style={{ fontSize, lineHeight }}
    >
      {children}
    </div>
  );
}
