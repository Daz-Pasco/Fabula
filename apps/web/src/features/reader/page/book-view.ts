import type { TextPoint, TextRange } from "@fabula/contracts/reader/text";
import type {
  PagerController,
  PagerDirection,
} from "@fabula/ui/primitives/pager";
import type { ReactNode } from "react";

export interface LoadedSection {
  index: number;
  content: ReactNode;
}

export interface BookViewProps {
  pager: PagerController;
  sections: readonly LoadedSection[];
  place: TextPoint;
  highlight: TextRange | null;
  isSpread: boolean;
  typography: string;
  onMove: (place: TextPoint) => void;
  onShow: (place: TextPoint) => void;
  onFollow: (place: TextPoint) => void;
  onLeave: (section: number, direction: PagerDirection) => void;
}
