import type { PagerDirection } from "@fabula/ui/primitives/pager";
import { useShortcut } from "@fabula/ui/utils/shortcut";

const whileHeld = { repeat: true };

export function useTurnKeys(turn: (direction: PagerDirection) => void) {
  useShortcut("arrowleft pageup", () => turn(-1), whileHeld);
  useShortcut("arrowright pagedown", () => turn(1), whileHeld);
}
