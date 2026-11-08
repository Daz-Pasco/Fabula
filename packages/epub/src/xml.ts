import { DomHandler, type Element, type ParentNode } from "domhandler";
import { DomUtils, Parser, type ParserOptions } from "htmlparser2";
import type { Archive } from "./archive";
import { UnreadableEpub } from "./errors";

const maxDepth = 100;

class LimitedHandler extends DomHandler {
  override onopentag(name: string, attributes: Record<string, string>) {
    if (this.tagStack.length > maxDepth) {
      throw new UnreadableEpub("A document is nested too deeply", {
        reason: "too-large",
      });
    }

    super.onopentag(name, attributes);
  }
}

function parse(text: string, options?: ParserOptions) {
  const handler = new LimitedHandler();

  new Parser(handler, options).end(text);

  return handler.root;
}

const htmlEntity = /&(?!(?:amp|lt|gt|quot|apos);)[a-z][a-z\d]*;/gi;

function withoutHtmlEntities(xml: string) {
  return xml.replace(htmlEntity, (entity) =>
    Array.from(
      DomUtils.textContent(parse(entity)),
      (character) => `&#${character.codePointAt(0)};`,
    ).join(""),
  );
}

export function readText(archive: Archive, path: string) {
  const bytes = archive.read(path);

  try {
    return withoutHtmlEntities(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes),
    );
  } catch (cause) {
    throw new UnreadableEpub(`${path} is not UTF-8 text`, { cause });
  }
}

export function readXml(archive: Archive, path: string) {
  return parse(readText(archive, path), { xmlMode: true });
}

export function parseHtml(html: string) {
  return parse(html);
}

export function elementsNamed(parent: ParentNode, tag: string): Element[] {
  return DomUtils.getElementsByTagName(
    (name) => name === tag || name.endsWith(`:${tag}`),
    parent,
  );
}

export function words(value: string | undefined) {
  return value?.split(/\s+/).filter(Boolean) ?? [];
}
