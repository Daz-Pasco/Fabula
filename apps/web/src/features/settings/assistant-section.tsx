import {
  type AssistantSettings,
  answerLengths,
  assistantNameLength,
  assistantTones,
  defaultAssistantSettings,
  readerNameLength,
  wishesLength,
} from "@fabula/contracts/assistant/settings";
import { Button } from "@fabula/ui/primitives/button";
import { Checkbox } from "@fabula/ui/primitives/checkbox";
import { Input } from "@fabula/ui/primitives/input";
import { Skeleton } from "@fabula/ui/primitives/skeleton";
import { Textarea } from "@fabula/ui/primitives/textarea";
import { useQuery } from "@tanstack/react-query";
import { useApp } from "../../app/context";
import { assistantSettingsQuery } from "../../shared/assistant-settings";
import { LoadFailure } from "../../shared/load-failure";
import { OutdatedDraft } from "../preferences/outdated-draft";
import { AssistantLook } from "./assistant-look";
import { AssistantPreview } from "./assistant-preview";
import { ChoiceControl } from "./choice-control";
import { SettingsGroup, SettingsRow } from "./section";
import { UnsavedChanges } from "./unsaved-changes";
import { UnsavedChangesGuard } from "./unsaved-changes-guard";
import { useAssistantDraft } from "./use-assistant-draft";

const toneLabels = {
  friendly: "Friendly",
  direct: "Direct",
  literary: "Literary",
  playful: "Playful",
};

const lengthLabels = {
  short: "Short",
  balanced: "Medium",
  detailed: "Detailed",
};

export function AssistantSection() {
  const { orpc } = useApp();
  const settings = useQuery(assistantSettingsQuery(orpc));

  if (settings.data) return <AssistantForm saved={settings.data} />;

  if (settings.isError) {
    return (
      <LoadFailure
        message="Could not load the assistant settings."
        isRetrying={settings.isFetching}
        onRetry={() => void settings.refetch()}
      />
    );
  }

  return (
    <section
      aria-label="Loading assistant settings"
      aria-busy="true"
      className="flex flex-col gap-8"
    >
      <Skeleton className="h-96" />
      <Skeleton className="h-56" />
    </section>
  );
}

function AssistantForm({ saved }: { saved: AssistantSettings }) {
  const { draft, change, ...changes } = useAssistantDraft(saved);

  return (
    <>
      <SettingsGroup
        id="assistant-look-title"
        title="Look"
        action={
          <Button
            variant="muted"
            size="sm"
            onClick={() => change(defaultAssistantSettings)}
          >
            Reset all
          </Button>
        }
      >
        <AssistantPreview settings={draft} />
        <SettingsRow title="Name">
          <Input
            aria-label="Name"
            value={draft.name}
            maxLength={assistantNameLength}
            aria-invalid={draft.name.trim() === ""}
            onValueChange={(name) => change({ name })}
            className="sm:w-56"
          />
        </SettingsRow>
        <AssistantLook settings={draft} onChange={change} />
      </SettingsGroup>
      <SettingsGroup
        id="assistant-writing-title"
        title="Writing"
        description="Style and answer length are for the chat. In the reader the answers stay close to the book."
      >
        <SettingsRow title="Style">
          <ChoiceControl
            label="Style"
            value={draft.tone}
            options={assistantTones}
            labels={toneLabels}
            onChange={(tone) => change({ tone })}
          />
        </SettingsRow>
        <SettingsRow title="Answers">
          <ChoiceControl
            label="Answers"
            value={draft.length}
            options={answerLengths}
            labels={lengthLabels}
            onChange={(length) => change({ length })}
          />
        </SettingsRow>
        <SettingsRow
          title="Avoid spoilers"
          description="No twists or endings unless you ask. In the reader, answers stop at the page you have reached."
        >
          <Checkbox
            aria-label="Avoid spoilers"
            checked={draft.avoidSpoilers}
            onCheckedChange={(avoidSpoilers) => change({ avoidSpoilers })}
          />
        </SettingsRow>
      </SettingsGroup>
      <SettingsGroup
        id="assistant-you-title"
        title="About you"
        description="Only for the chat."
      >
        <SettingsRow title="What to call you">
          <Input
            aria-label="What to call you"
            placeholder="Optional"
            value={draft.readerName}
            maxLength={readerNameLength}
            onValueChange={(readerName) => change({ readerName })}
            className="sm:w-56"
          />
        </SettingsRow>
        <div className="flex flex-col gap-3 p-4 sm:px-5">
          <h3 id="assistant-wishes" className="text-label">
            Anything else it should know
          </h3>
          <Textarea
            aria-labelledby="assistant-wishes"
            placeholder="I read on the train, so I like short chapters. Answer in Italian."
            rows={3}
            maxLength={wishesLength}
            value={draft.wishes}
            onValueChange={(wishes) => change({ wishes })}
          />
        </div>
      </SettingsGroup>
      {changes.hasEdits ? <UnsavedChangesGuard /> : null}
      {changes.isOutdated ? (
        <OutdatedDraft
          subject="assistant settings"
          keepEdits={changes.keepEdits}
          discardEdits={changes.discardEdits}
        />
      ) : changes.hasEdits ? (
        <UnsavedChanges
          isSaving={changes.isSaving}
          canSave={changes.canSave}
          onDiscard={changes.discardEdits}
          onSave={changes.save}
        />
      ) : null}
    </>
  );
}
