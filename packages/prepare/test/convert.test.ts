import { createZipArchiveSync, ZipEntry } from "node:zlib";
import { outlineSchema } from "@fabula/contracts/reader/outline";
import type { PreparedText } from "@fabula/epub/prepare";
import { describe, expect, test } from "vitest";
import { prepareDocument, UnreadableDocument } from "../src/convert";
import { buildPdf, drawing, line } from "./build-pdf";

const prepareTxt = (text: string) => prepareDocument("txt", Buffer.from(text));

const textContent = (html: string) =>
  html
    .replace(/<[^>]*>/g, "")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");

function expectSameCoordinates({ outline, sections }: PreparedText) {
  expect(outlineSchema.parse(outline)).toEqual(outline);
  expect(sections.map(({ html }) => textContent(html))).toEqual(
    sections.map(({ text }) => text),
  );
  expect(outline.sections).toEqual(
    sections.map(({ text }) => ({ length: text.length })),
  );
}

describe("a TXT", () => {
  test("keeps paragraphs, lines and markup as they are written", async () => {
    const text = await prepareTxt(
      "\uFEFFPerché 👩‍🚀?\r\n\r\n\r\n  <b>one</b> &amp;\t two\rthree\n \n<script>x</script>",
    );

    expect(text.sections).toEqual([
      {
        html: "<div><p>Perché 👩‍🚀?</p>\n<p>&lt;b&gt;one&lt;/b&gt; &amp;amp; two<br>\nthree</p>\n<p>&lt;script&gt;x&lt;/script&gt;</p></div>",
        text: "Perché 👩‍🚀?\n<b>one</b> &amp; two\nthree\n<script>x</script>",
      },
    ]);
    expect(text.outline).toMatchObject({ language: "und", contents: [] });
    expectSameCoordinates(text);
  });
});

describe("a PDF", () => {
  test("becomes paragraphs, with its pages as contents", async () => {
    const text = await prepareDocument(
      "pdf",
      buildPdf(
        [
          [
            line(50, 700, "A title", 20),
            line(50, 660, "The first para-"),
            line(50, 648, "graph has <b>three</b>"),
            line(50, 636, "lines & \u0001 too."),
            line(60, 624, "The second starts further in."),
          ].join("\n"),
          drawing,
          [
            line(50, 700, "Left one"),
            line(50, 688, "left two"),
            line(300, 700, "Right one"),
            line(300, 688, "right two"),
          ].join("\n"),
        ],
        "/Lang (it-IT)",
      ),
    );
    const [section] = text.sections;

    expect(section?.text.split("\n")).toEqual([
      "A title",
      "The first paragraph has <b>three</b> lines & 😀 too.",
      "The second starts further in.",
      "Left one left two",
      "Right one right two",
    ]);
    expect(text.outline.language).toBe("it-IT");
    expect(
      text.outline.contents.map(({ title, at }) => [
        title,
        section?.text.slice(at.offset, at.offset + 8),
      ]),
    ).toEqual([
      ["Page 1", "A title\n"],
      ["Page 3", "Left one"],
    ]);
    expectSameCoordinates(text);
  });
});

function buildEpub() {
  const files = {
    "META-INF/container.xml": `<container><rootfile full-path="book.opf"/></container>`,
    "book.opf": `<package>
      <item id="text" href="text.xhtml" media-type="application/xhtml+xml"/>
      <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
      <itemref idref="text"/>
    </package>`,
    "text.xhtml": "<html><body><p>Words</p></body></html>",
    "nav.xhtml": `<html><body><nav epub:type="toc"><ol><li><a href="text.xhtml">One</a></li></ol></nav></body></html>`,
  };

  return Buffer.concat([
    ...createZipArchiveSync(
      Object.entries(files).map(([path, text]) =>
        ZipEntry.createSync(path, Buffer.from(text)),
      ),
    ),
  ]);
}

test("an EPUB becomes its sections", async () => {
  const text = await prepareDocument("epub", buildEpub());

  expect(text.sections.map((section) => section.text)).toEqual(["Words"]);
  expectSameCoordinates(text);
});

test.each([
  ["txt", "a binary file", "encoding", Buffer.from("a\0b")],
  ["epub", "not an archive", "damaged", Buffer.from("PK, but not really")],
  ["pdf", "scanned pages", "no-text", buildPdf([drawing, drawing])],
] as const)("a %s is refused: %s", async (format, _case, reason, file) => {
  await expect(prepareDocument(format, file)).rejects.toThrow(
    expect.objectContaining({ name: UnreadableDocument.name, reason }),
  );
});
