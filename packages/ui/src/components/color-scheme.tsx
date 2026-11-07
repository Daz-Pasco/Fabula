import {
  createColorScheme as createColorSchemePreference,
  createCookieStorage,
} from "@ui-sdk/core";
import { usePreference } from "@ui-sdk/react/preferences";
import { createContext, type ReactNode, useContext, useState } from "react";
import { reveal } from "../utils/reveal";

function createColorScheme(cookies: string | null) {
  return createColorSchemePreference({
    storage: createCookieStorage("fabula.color-scheme", {
      cookie: cookies,
    }),
  });
}

const ColorSchemeContext = createContext<ReturnType<
  typeof createColorScheme
> | null>(null);

export function ColorSchemeProvider({
  cookies,
  children,
}: {
  cookies: string | null;
  children: ReactNode;
}) {
  const [colorScheme] = useState(() => createColorScheme(cookies));

  return (
    <ColorSchemeContext value={colorScheme}>{children}</ColorSchemeContext>
  );
}

export function useColorScheme() {
  const colorScheme = useContext(ColorSchemeContext);

  if (!colorScheme) {
    throw new Error("ColorSchemeProvider is missing");
  }

  return {
    ...usePreference(colorScheme),
    set: (next: "light" | "dark", control: EventTarget | null) =>
      reveal(control, () => colorScheme.set(next)),
  };
}
