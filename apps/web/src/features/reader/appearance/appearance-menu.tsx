import {
  fontSizes,
  lineHeights,
  type ReaderSettings,
} from "@fabula/contracts/reader/settings";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@fabula/ui/primitives/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@fabula/ui/primitives/tooltip";
import { buttonVariants } from "@fabula/ui/variants/button";
import { ALargeSmall } from "lucide-react";
import type { ReactNode } from "react";
import { ChoiceField } from "./choice-field";
import { LayoutField } from "./layout-field";
import { StepField } from "./step-field";
import { ThemeField } from "./theme-field";

const fonts: { value: ReaderSettings["font"]; label: ReactNode }[] = [
  { value: "serif", label: <span className="font-serif">Serif</span> },
  { value: "sans", label: "Sans" },
];

export function AppearanceMenu({
  settings,
  onChange,
}: {
  settings: ReaderSettings;
  onChange: (settings: ReaderSettings) => void;
}) {
  return (
    <Popover>
      <Tooltip delay={160}>
        <TooltipTrigger
          render={
            <PopoverTrigger
              aria-label="Appearance"
              className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
            />
          }
        >
          <ALargeSmall aria-hidden="true" className="size-5" />
        </TooltipTrigger>
        <TooltipContent side="bottom">Appearance</TooltipContent>
      </Tooltip>
      <PopoverContent align="end" className="w-80 gap-5">
        <PopoverTitle className="sr-only">Appearance</PopoverTitle>
        <ThemeField
          value={settings.theme}
          onChange={(theme) => onChange({ ...settings, theme })}
        />
        <LayoutField
          value={settings.flow}
          onChange={(flow) => onChange({ ...settings, flow })}
        />
        <ChoiceField
          label="Typeface"
          choices={fonts}
          value={settings.font}
          onChange={(font) => onChange({ ...settings, font })}
        />
        <div className="grid gap-2">
          <StepField
            label="Font size"
            shown={String(settings.fontSize)}
            value={settings.fontSize}
            limits={fontSizes}
            step={2}
            onChange={(fontSize) => onChange({ ...settings, fontSize })}
          />
          <StepField
            label="Line height"
            shown={settings.lineHeight.toFixed(1)}
            value={settings.lineHeight}
            limits={lineHeights}
            step={0.1}
            onChange={(lineHeight) => onChange({ ...settings, lineHeight })}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
