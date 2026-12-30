import "./palette.css";
import type { ReaderSettings } from "@fabula/contracts/reader/settings";
import { useColorScheme } from "@fabula/ui/components/color-scheme";

export function usePalette() {
  const { resolved } = useColorScheme();

  return (theme: ReaderSettings["theme"]) => {
    const palette = theme === "system" ? resolved : theme;

    return {
      "data-palette": palette,
      "data-color-scheme": palette === "dark" ? "dark" : "light",
    };
  };
}
