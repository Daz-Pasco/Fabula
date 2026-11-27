import type { AssistantTool } from "@fabula/contracts/assistant";
import {
  BookOpen,
  Library,
  type LucideIcon,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";

interface ToolLabels {
  icon: LucideIcon;
  done: string;
  busy: string;
}

export const toolLabels: Record<AssistantTool, ToolLabels> = {
  searchBooks: {
    icon: Search,
    done: "Searched the catalog",
    busy: "Searching the catalog",
  },
  getBookDetails: {
    icon: BookOpen,
    done: "Read about a book",
    busy: "Reading about a book",
  },
  getMyLibrary: {
    icon: Library,
    done: "Checked your library",
    busy: "Checking your library",
  },
  getMyPreferences: {
    icon: SlidersHorizontal,
    done: "Checked your interests",
    busy: "Checking your interests",
  },
  getRecommendations: {
    icon: Sparkles,
    done: "Looked for recommendations",
    busy: "Looking for recommendations",
  },
  proposeLibraryChange: {
    icon: Library,
    done: "Prepared a change to your library",
    busy: "Preparing a change to your library",
  },
  proposePreferencesChange: {
    icon: SlidersHorizontal,
    done: "Prepared a change to your interests",
    busy: "Preparing a change to your interests",
  },
};
