import { recommendationInput } from "@fabula/contracts/recommendations";
import { getDatabase, snapshot } from "@fabula/db/connection";
import { findGenre } from "../../catalog";
import { recommendBooks } from "../../recommendations";
import { saveRecommendation } from "../queries/active-run";
import { defineTool } from "./define-tool";
import { describeBook } from "./shared";

export const getRecommendations = defineTool({
  name: "getRecommendations",
  description:
    "Recommend books for this reader. Fabula shows them the returned list as it is. An editorial selection is only ordered by title.",
  input: recommendationInput,
  prepare: async (run, { limit, genre, ...rest }) => {
    const label = genre.trim()
      ? await getDatabase().transaction((tx) => findGenre(tx, genre), snapshot)
      : "";
    const filter = { ...rest, genre: label ?? genre.trim() };
    const selection = await recommendBooks(
      run.actor,
      { ...filter, limit },
      run.controller.signal,
    );
    return { filter, selection };
  },
  apply: async (transaction, run, recommendation) => {
    const { selection } = recommendation;

    await saveRecommendation(transaction, run.id, recommendation);

    if (selection.outcome === "empty") return selection;

    return {
      ...selection,
      items: selection.items.map(({ work, ...ranking }) => ({
        ...describeBook(work),
        ...ranking,
      })),
    };
  },
  onSaved: (run, recommendation) => {
    run.recommendations.push(recommendation);
  },
});
