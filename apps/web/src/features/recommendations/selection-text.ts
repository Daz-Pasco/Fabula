import type {
  RankedWork,
  Recommendations,
} from "@fabula/contracts/recommendations";

type Ranked = Extract<Recommendations, { outcome: "ranked" }>;
type Editorial = Extract<Recommendations, { outcome: "editorial" }>;

const methods: Record<Ranked["method"], string> = {
  tfidf:
    "TF-IDF compares titles, authors, genres and subjects with your interests and favorites.",
  als: "ALS uses the books you favorited or rated at least four stars.",
  rrf: "Weighted rank fusion (RRF) combines content and collaborative rankings when available.",
  most_popular:
    "Most popular orders books by how many readers rated them positively.",
};

const unavailable =
  "Personalized recommendations are unavailable. Shown in title order.";

const editorialReasons: Record<Editorial["reason"], string> = {
  no_signal:
    "Choose genres or favorite books to personalize your recommendations. Shown in title order.",
  no_matches: "No personalized matches yet. Shown in title order.",
  unindexed_candidates: unavailable,
  unavailable,
};

const reasons: Record<RankedWork["reasons"][number], string> = {
  favorites: "By favorites",
  genres: "By genre",
  collaborative: "By similar readers",
  popularity: "By popularity",
};

export function selectionTitle(selection: Recommendations) {
  if (selection.outcome === "editorial") return "Editorial selection";

  return selection.outcome === "ranked" && selection.method === "most_popular"
    ? "Popular books"
    : "Recommended for you";
}

export function selectionNotice(selection: Recommendations) {
  switch (selection.outcome) {
    case "empty":
      return "No books to recommend for this request.";
    case "ranked":
      return undefined;
    case "editorial":
      return editorialReasons[selection.reason];
  }
}

export function selectionMethod(selection: Recommendations) {
  if (selection.outcome !== "ranked") return undefined;

  const { candidates, covered } = selection.coverage;
  const method = methods[selection.method];

  return covered < candidates
    ? `${method} The model covers ${covered} of ${candidates} books.`
    : method;
}

export function selectedBooks(selection: Recommendations) {
  switch (selection.outcome) {
    case "empty":
      return [];
    case "editorial":
      return selection.items.map(({ work }) => ({ work, why: [] }));
    case "ranked":
      return selection.items.map((item) => ({
        work: item.work,
        why: item.reasons.map((reason) => reasons[reason]),
      }));
  }
}
