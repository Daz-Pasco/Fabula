import {
  type AssistantSettings,
  assistantColors,
  assistantFaces,
} from "@fabula/contracts/assistant/settings";
import { DotFace } from "@fabula/ui/components/dot-face";
import { RadioGroup, RadioSwatch } from "@fabula/ui/primitives/radio-group";
import { SettingsRow } from "./section";

const colorLabels: Record<AssistantSettings["color"], string> = {
  blue: "Blue",
  violet: "Violet",
  pink: "Pink",
  red: "Red",
  orange: "Orange",
  green: "Green",
  teal: "Teal",
  graphite: "Graphite",
};

const faceLabels: Record<AssistantSettings["face"], string> = {
  smile: "Smiling",
  calm: "Calm",
  curious: "Curious",
  wink: "Winking",
  sleepy: "Sleepy",
  glasses: "With glasses",
};

const rowStyle = "flex flex-wrap gap-1 max-sm:-mx-1";

export function AssistantLook({
  settings: { color, face },
  onChange,
}: {
  settings: AssistantSettings;
  onChange: (change: Partial<AssistantSettings>) => void;
}) {
  return (
    <>
      <SettingsRow title="Color">
        <RadioGroup
          aria-label="Color"
          value={color}
          onValueChange={(next) => {
            if (next) onChange({ color: next });
          }}
          className={rowStyle}
        >
          {assistantColors.map((value) => (
            <RadioSwatch key={value} value={value} label={colorLabels[value]}>
              <DotFace color={value} face={face} />
            </RadioSwatch>
          ))}
        </RadioGroup>
      </SettingsRow>
      <SettingsRow title="Face">
        <RadioGroup
          aria-label="Face"
          value={face}
          onValueChange={(next) => {
            if (next) onChange({ face: next });
          }}
          className={rowStyle}
        >
          {assistantFaces.map((value) => (
            <RadioSwatch key={value} value={value} label={faceLabels[value]}>
              <DotFace color={color} face={value} />
            </RadioSwatch>
          ))}
        </RadioGroup>
      </SettingsRow>
    </>
  );
}
