import {
  entryAt,
  type Outline,
  progressOf,
} from "@fabula/contracts/reader/outline";
import type { TextPoint } from "@fabula/contracts/reader/text";

export function readingStatus(outline: Outline, place: TextPoint) {
  return {
    title: entryAt(outline, place)?.title,
    percent: Math.round(progressOf(outline, place) * 100),
  };
}
