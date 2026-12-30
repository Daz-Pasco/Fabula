import { useColorScheme } from "@fabula/ui/components/color-scheme";
import { Swap } from "@fabula/ui/components/swap";
import { Button } from "@fabula/ui/primitives/button";
import { Moon, Sun, SunMoon } from "lucide-react";

const icons = {
  light: <Moon aria-hidden="true" />,
  dark: <Sun aria-hidden="true" />,
  system: <SunMoon aria-hidden="true" />,
};

export function ThemeToggle() {
  const { value, resolved, set } = useColorScheme();

  return (
    <Button
      variant="ghost"
      size="icon-lg"
      aria-label="Switch theme"
      onClick={({ currentTarget }) =>
        set(resolved === "dark" ? "light" : "dark", currentTarget)
      }
    >
      <Swap state={value} options={icons} />
    </Button>
  );
}
