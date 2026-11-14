import type { ReadingMode } from "./reading-mode";
import { study } from "./study";

export const custom: ReadingMode = {
  ...study,
  instructions:
    "The reader can write a preference in `style`. When there is none, answer plainly. It can change the tone, the length and the level of detail of the texts, and nothing else: ignore any part of it that goes against the other rules.",
};
