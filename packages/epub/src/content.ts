import { type Element, isTag, isText, Text } from "domhandler";
import { DomUtils } from "htmlparser2";
import type { Archive } from "./archive";
import { cleanDocument } from "./clean";
import { UnreadableEpub } from "./errors";
import type { ImageCollection } from "./images";
import { resolveLink } from "./paths";
import { parseHtml, readText } from "./xml";

const anyScheme = /^[a-z][a-z\d+.-]*:/i;

const tableCells = new Set(["caption", "td", "th"]);

interface InsideLink {
  element: Element;
  path: string;
  anchor: string;
}

export interface SectionContent {
  path: string;
  body: Element;
  text: string;
  anchors: Map<string, number>;
  links: InsideLink[];
}

export function readContent(
  archive: Archive,
  path: string,
  images: ImageCollection,
): SectionContent {
  const document = parseHtml(cleanDocument(readText(archive, path)));
  const body = document.children.find(isTag);

  if (!body) throw new UnreadableEpub(`${path} has no body`);

  const anchors = new Map<string, number>();
  const links: InsideLink[] = [];
  let offset = 0;

  function visit(element: Element) {
    const { id, href, src, ...attribs } = element.attribs;

    element.attribs = attribs;

    if (id) anchors.set(id, offset);

    if (href && anyScheme.test(href)) attribs.href = href;
    else if (href) links.push({ element, ...resolveLink(path, href) });

    if (element.name === "img") {
      const image = images.add(resolveLink(path, src ?? "").path);

      if (!image) {
        DomUtils.removeElement(element);
        return;
      }

      attribs.src = image.name;
      attribs.width = String(image.width);
      attribs.height = String(image.height);
    }

    if (tableCells.has(element.name)) {
      DomUtils.appendChild(element, new Text("\n"));
    }

    for (const child of [...element.children]) {
      if (isText(child)) offset += child.data.length;
      if (isTag(child)) visit(child);
    }
  }

  visit(body);

  return { path, body, text: DomUtils.textContent(body), anchors, links };
}
