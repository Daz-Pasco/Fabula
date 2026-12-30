import { styleLength } from "@fabula/contracts/reader/limits";
import { Checkbox } from "@fabula/ui/primitives/checkbox";
import { Field, FieldLabel } from "@fabula/ui/primitives/field";
import { Input } from "@fabula/ui/primitives/input";
import type { QuestionDraft } from "./question-draft";

export function ModeOptions({
  draft: { mode, style, protect },
  selected,
  onChange,
}: {
  draft: QuestionDraft;
  selected: string | null;
  onChange: (change: Partial<QuestionDraft>) => void;
}) {
  if (mode === "spoiler-free") return null;

  return (
    <div className="mb-1 flex flex-col gap-2 border-b px-2 pt-1 pb-2.5">
      {mode === "passage" ? (
        <p className="line-clamp-2 text-xs text-muted-foreground">
          {selected
            ? `“${selected.trim()}”`
            : "Select a passage in the text first."}
        </p>
      ) : null}
      {mode === "custom" ? (
        <Input
          aria-label="Style or level of detail"
          placeholder="Style or level of detail"
          value={style}
          maxLength={styleLength}
          onValueChange={(next) => onChange({ style: next })}
        />
      ) : null}
      <Field orientation="horizontal">
        <Checkbox
          checked={protect}
          onCheckedChange={(next) => onChange({ protect: next })}
        />
        <FieldLabel className="text-xs font-normal">
          Limit to what I have read
        </FieldLabel>
      </Field>
    </div>
  );
}
