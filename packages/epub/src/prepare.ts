import type { Outline } from "@fabula/contracts/reader/outline";
import { DomUtils } from "htmlparser2";
import { openArchive } from "./archive";
import { readContent } from "./content";
import { UnreadableEpub } from "./errors";
import { collectImages, type PreparedImage } from "./images";
import { type FindPlace, readNavigation } from "./navigation";
import { readPackage } from "./package";

interface PreparedSection {
  html: string;
  text: string;
}

export interface PreparedText {
  outline: Outline;
  sections: PreparedSection[];
  images: PreparedImage[];
}

export function prepareEpub(file: Buffer): PreparedText {
  const archive = openArchive(file);
  const { language, sections: paths, navigation } = readPackage(archive);
  const images = collectImages(archive);
  const sections = paths.map((path) => readContent(archive, path, images));

  if (!sections.some(({ text }) => text.trim())) {
    throw new UnreadableEpub("The book has no text", { reason: "no-text" });
  }

  const places = new Map(
    sections.map(({ path, anchors }, section) => [path, { section, anchors }]),
  );
  const find: FindPlace = ({ path, anchor }) => {
    const place = places.get(path);
    if (!place) return;

    return { section: place.section, offset: place.anchors.get(anchor) ?? 0 };
  };

  for (const { element, ...link } of sections.flatMap(({ links }) => links)) {
    const target = find(link);

    if (target) {
      element.attribs["data-section"] = String(target.section);
      element.attribs["data-offset"] = String(target.offset);
    }
  }

  return {
    outline: {
      language,
      ...readNavigation(archive, navigation, find),
      sections: sections.map(({ text }) => ({ length: text.length })),
    },
    sections: sections.map(({ body, text }) => ({
      html: DomUtils.getOuterHTML(body, { encodeEntities: "utf8" }),
      text,
    })),
    images: images.all(),
  };
}
