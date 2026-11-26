import { type Voice, voices } from "@fabula/contracts/reader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@fabula/ui/primitives/select";
import { cn } from "@fabula/ui/utils/cn";
import { LoaderCircle, Pause, Play } from "lucide-react";
import { ToolbarButton } from "../toolbar-button";
import type { useReadAloud } from "./use-read-aloud";

const names: Record<Voice, string> = {
  af_heart: "Heart · US",
  bf_emma: "Emma · UK",
};

const speakers = voices.map((value) => ({ value, label: names[value] }));
const speeds = [0.75, 1, 1.25, 1.5, 2].map((value) => ({
  value,
  label: `${value}×`,
}));

function Choice<T extends string | number>({
  label,
  value,
  options,
  className,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  className: string;
  onChange: (value: T) => void;
}) {
  return (
    <Select
      value={value}
      items={options}
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
    >
      <SelectLabel className="sr-only">{label}</SelectLabel>
      <SelectTrigger
        variant="ghost"
        className={cn("max-sm:gap-0.5 max-sm:px-1 max-sm:text-xs", className)}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function SpeechBar({
  speech,
}: {
  speech: ReturnType<typeof useReadAloud>;
}) {
  const { playback, voice, speed, changeVoice, changeSpeed, toggle, controls } =
    speech;
  if (!playback) return null;
  const { range, paused } = playback;
  const action = !range ? "Preparing audio" : paused ? "Resume" : "Pause";
  const Icon = !range ? LoaderCircle : paused ? Play : Pause;

  return (
    <section
      ref={controls}
      aria-label="Read aloud"
      className="flex min-w-0 items-center"
    >
      <ToolbarButton label={action} isDisabled={!range} onClick={toggle}>
        <Icon
          aria-hidden="true"
          className={!range ? "motion-safe:animate-spin" : undefined}
        />
      </ToolbarButton>
      <Choice
        label="Voice"
        value={voice}
        options={speakers}
        className="min-w-0 shrink"
        onChange={changeVoice}
      />
      <Choice
        label="Speed"
        value={speed}
        options={speeds}
        className="shrink-0"
        onChange={changeSpeed}
      />
    </section>
  );
}
