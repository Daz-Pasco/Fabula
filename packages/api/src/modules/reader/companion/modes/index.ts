import type { ReadingModeName } from "@fabula/contracts/reader/companion";
import { custom } from "./custom";
import { passageAnalysis } from "./passage";
import type { ReadingMode } from "./reading-mode";
import { spoilerFree } from "./spoiler-free";
import { study } from "./study";

export const modes: Record<ReadingModeName, ReadingMode> = {
  study,
  "spoiler-free": spoilerFree,
  passage: passageAnalysis,
  custom,
};
