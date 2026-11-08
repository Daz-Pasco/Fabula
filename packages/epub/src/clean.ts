import sanitizeHtml from "sanitize-html";

const tableParts = new Set(["table", "thead", "tbody", "tfoot", "tr"]);

const options: sanitizeHtml.IOptions = {
  parser: { xmlMode: true },
  allowedTags: [...sanitizeHtml.defaults.allowedTags, "img"],
  nonTextTags: [
    "title",
    "script",
    "style",
    "template",
    "iframe",
    "object",
    "audio",
    "video",
    "canvas",
    "form",
    "math",
    "svg",
  ],
  allowedAttributes: {
    "*": ["id", "lang", "dir", "data-type"],
    a: ["href"],
    img: ["src", "alt"],
    ol: ["start", "type"],
    td: ["colspan", "rowspan"],
    th: ["colspan", "rowspan"],
  },
  allowedClasses: { "*": [/^i\d+$/, "together", "continued", "telegram"] },
  allowedSchemes: ["http", "https", "mailto"],
  nonBooleanAttributes: ["*"],
  transformTags: {
    body: "div",
    "*": (tagName, { "epub:type": type = "", "xml:lang": lang, ...attribs }) =>
      "hidden" in attribs
        ? { tagName: "template", attribs: {} }
        : {
            tagName,
            attribs: {
              ...attribs,
              "data-type": type,
              lang: lang ?? attribs.lang ?? "",
            },
          },
  },
  textFilter: (text, parent) =>
    tableParts.has(parent) && !text.trim()
      ? ""
      : text.replace(/[ \t\r\n\f]+/g, (run) =>
          run.includes("\n") ? "\n" : " ",
        ),
};

export function cleanDocument(xhtml: string) {
  return sanitizeHtml(xhtml, options);
}
