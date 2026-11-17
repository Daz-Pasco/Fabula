import "./reading.css";
import parse, { Element } from "html-react-parser";
import { memo } from "react";

export const SectionContent = memo(function SectionContent({
  html,
  imagesUrl,
}: {
  html: string;
  imagesUrl: string;
}) {
  return parse(html, {
    replace: (node) => {
      if (!(node instanceof Element)) return;

      const { attribs, name } = node;

      if (name === "img") {
        attribs.src = `${imagesUrl}/${attribs.src}`;
        attribs.decoding = "async";
        attribs.style = `--width: ${attribs.width}; --height: ${attribs.height}`;
      } else if (attribs["data-section"]) {
        attribs.href = `#${attribs["data-section"]}.${attribs["data-offset"]}`;
      } else if (name === "a" && attribs.href) {
        attribs.target = "_blank";
        attribs.rel = "noopener noreferrer";
      }
    },
  });
});
