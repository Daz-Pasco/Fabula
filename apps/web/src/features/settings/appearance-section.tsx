import { useColorScheme } from "@fabula/ui/components/color-scheme";
import { RadioCard, RadioGroup } from "@fabula/ui/primitives/radio-group";
import { COLOR_SCHEMES } from "../../shared/color-schemes";
import { PagePreview } from "./page-preview";

export function AppearanceSection() {
  const colorScheme = useColorScheme();

  return (
    <section aria-labelledby="theme-title" className="flex flex-col gap-3">
      <div className="space-y-0.5">
        <h2 id="theme-title" className="text-section">
          Theme
        </h2>
        <p className="text-sm text-muted-foreground">
          Saved in this browser only.
        </p>
      </div>
      <RadioGroup
        aria-labelledby="theme-title"
        value={colorScheme.value === "system" ? null : colorScheme.value}
        onValueChange={(next, { event }) => {
          if (next) colorScheme.set(next, event?.target ?? null);
        }}
        className="grid-cols-1 gap-4 sm:grid-cols-2"
      >
        {COLOR_SCHEMES.map(({ value, label, icon: Icon }) => (
          <RadioCard
            key={value}
            value={value}
            preview={<PagePreview scheme={value} />}
          >
            <Icon aria-hidden="true" />
            {label}
          </RadioCard>
        ))}
      </RadioGroup>
    </section>
  );
}
