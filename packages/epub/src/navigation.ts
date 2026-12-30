import type { ContentsEntry, Outline } from "@fabula/contracts/reader/outline";
import type { TextPoint } from "@fabula/contracts/reader/text";
import { type Element, isTag } from "domhandler";
import { DomUtils } from "htmlparser2";
import type { Archive } from "./archive";
import { resolveLink } from "./paths";
import { elementsNamed, readXml, words } from "./xml";

export type FindPlace = (link: {
  path: string;
  anchor: string;
}) => TextPoint | undefined;

const childrenNamed = (parent: Element, ...names: string[]) =>
  parent.children.filter(isTag).filter(({ name }) => names.includes(name));

const titleOf = (element: Element) =>
  words(DomUtils.textContent(element)).join(" ");

export function readNavigation(
  archive: Archive,
  path: string | undefined,
  find: FindPlace,
): Pick<Outline, "contents" | "start"> {
  const beginning = { section: 0, offset: 0 };

  if (!path) return { contents: [], start: beginning };

  const navigations = elementsNamed(readXml(archive, path), "nav");

  const navigationOf = (type: string) =>
    navigations.find(({ attribs }) =>
      words(attribs["epub:type"]).includes(type),
    );

  const placeOf = ({ attribs: { href } }: Element) =>
    href ? find(resolveLink(path, href)) : undefined;

  function readEntry(item: Element): ContentsEntry[] {
    const [label] = childrenNamed(item, "a", "span");
    const entries = readEntries(item);
    const at = (label && placeOf(label)) ?? entries[0]?.at;
    const title = label && titleOf(label);

    if (!at || !title) return entries;

    return [entries.length ? { title, at, entries } : { title, at }];
  }

  function readEntries(parent: Element): ContentsEntry[] {
    return childrenNamed(parent, "ol")
      .flatMap((list) => childrenNamed(list, "li"))
      .flatMap(readEntry);
  }

  const contents = navigationOf("toc");
  const landmarks = navigationOf("landmarks");
  const body =
    landmarks &&
    elementsNamed(landmarks, "a").find(({ attribs }) =>
      words(attribs["epub:type"]).includes("bodymatter"),
    );

  return {
    contents: contents ? readEntries(contents) : [],
    start: (body && placeOf(body)) ?? beginning,
  };
}
