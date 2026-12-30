import { passageAnalysis } from "./passage";
import type { ReadingMode } from "./reading-mode";
import { spoilerFree } from "./spoiler-free";
import { study } from "./study";

export const askedModes = ["spoiler-free", "study"] as const;

export type ReadingModeName = (typeof askedModes)[number] | "passage";

export const modes: Record<ReadingModeName, ReadingMode> = {
  "spoiler-free": spoilerFree,
  study,
  passage: passageAnalysis,
};
