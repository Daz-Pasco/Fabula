import type { ChatMiddleware } from "@tanstack/ai";
import type { LiveRun } from "../live-run";
import { getBookDetails } from "./get-book-details";
import { getMyLibrary } from "./get-my-library";
import { getMyPreferences } from "./get-my-preferences";
import { getRecommendations } from "./get-recommendations";
import { proposeLibraryChange } from "./propose-library-change";
import { proposePreferencesChange } from "./propose-preferences-change";
import { searchBooks } from "./search-books";

export function createToolset(run: LiveRun) {
  const reads = [
    searchBooks(run),
    getBookDetails(run),
    getMyLibrary(run),
    getMyPreferences(run),
    getRecommendations(run),
  ];
  const proposals = [proposeLibraryChange(run), proposePreferencesChange(run)];
  const unlockProposals: ChatMiddleware = {
    name: "fabula-proposals",
    onConfig: () => ({
      tools: [
        ...reads,
        ...proposals.filter(({ name }) => run.unlocked.has(name)),
      ],
    }),
    onToolPhaseComplete: (_context, { toolCalls }) => {
      if (!run.proposals.asked) return;

      run.proposals.asked = toolCalls.filter((call) =>
        proposals.some(({ name }) => name === call.function.name),
      ).length;
    },
  };

  return {
    tools: [...reads, ...proposals],
    middleware: [unlockProposals],
    toolExecution: "sequential" as const,
  };
}
