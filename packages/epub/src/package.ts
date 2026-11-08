import { DomUtils } from "htmlparser2";
import type { Archive } from "./archive";
import { UnreadableEpub } from "./errors";
import { languageOf } from "./language";
import { resolveLink } from "./paths";
import { elementsNamed, readXml, words } from "./xml";

interface EpubPackage {
  language: string;
  sections: string[];
  navigation: string | undefined;
  title: string | undefined;
  authors: string[];
  cover: string | undefined;
}

export function readPackage(archive: Archive): EpubPackage {
  const [root] = elementsNamed(
    readXml(archive, "META-INF/container.xml"),
    "rootfile",
  );
  const path = root?.attribs["full-path"];

  if (!path) throw new UnreadableEpub("The archive names no package");

  const document = readXml(archive, path);
  const items = elementsNamed(document, "item").map(({ attribs }) => ({
    id: attribs.id,
    path: resolveLink(path, attribs.href ?? "").path,
    isText: attribs["media-type"] === "application/xhtml+xml",
    properties: words(attribs.properties),
  }));

  const itemWith = (property: string) =>
    items.find(({ properties }) => properties.includes(property))?.path;

  const texts = new Map(
    items.filter(({ isText }) => isText).map(({ id, path }) => [id, path]),
  );
  const sections = elementsNamed(document, "itemref").map(({ attribs }) => {
    const section = texts.get(attribs.idref);

    if (!section) {
      throw new UnreadableEpub(`${attribs.idref} is not a document to read`);
    }

    return section;
  });

  if (!sections.length)
    throw new UnreadableEpub("The book has no text", { reason: "no-text" });

  if (new Set(sections).size !== sections.length) {
    throw new UnreadableEpub("The book repeats a document");
  }

  const [language] = elementsNamed(document, "language");
  const [title] = elementsNamed(document, "title");
  const oldCover = elementsNamed(document, "meta").find(
    ({ attribs }) => attribs.name === "cover",
  )?.attribs.content;

  return {
    language: languageOf(language && DomUtils.textContent(language)),
    sections,
    navigation: itemWith("nav"),
    title: title && DomUtils.textContent(title),
    authors: elementsNamed(document, "creator").map((creator) =>
      DomUtils.textContent(creator),
    ),
    cover:
      itemWith("cover-image") ??
      (oldCover ? items.find(({ id }) => id === oldCover)?.path : undefined),
  };
}
