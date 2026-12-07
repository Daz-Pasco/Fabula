import {
  commonSpan,
  readSoFar,
  selectedSpan,
} from "../src/modules/reader/companion/spans";

type Section = 0 | 1 | 2;
type Offset = 0 | 1 | 2;
const outline = {
  start: { section: 1, offset: 1 },
  sections: [{ length: 2 }, { length: 2 }, { length: 2 }],
  contents: [],
  language: "en",
};

let page = { section: 1, offset: 1 };
let selection = { section: 1, start: 0, end: 2 };

export const turn = (section: Section, offset: Offset) => {
  page = { section, offset };
};

export const select = (section: Section, start: Offset, end: Offset) => {
  if (start < end) selection = { section, start, end };
};

export const onlySelectedAndReadCharacters = () => {
  const part = selectedSpan({
    selection,
    readTo: page,
    question: "?",
    action: "find",
    mode: "passage",
    protect: true,
  });
  const span = commonSpan(part, readSoFar(outline, page));
  const begins = span.from.section * 3 + span.from.offset;
  const ends = span.to.section * 3 + span.to.offset;
  const limit = page.section * 3 + page.offset;
  const opens = limit < 4 ? page.section * 3 : 4;
  const wanted = selection.section * 3 + selection.start;
  const until = selection.section * 3 + selection.end;
  const first = Math.max(opens, wanted);
  const last = Math.min(limit, until);
  return first >= last ? begins >= ends : begins === first && ends === last;
};
