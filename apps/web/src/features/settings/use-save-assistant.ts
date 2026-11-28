import {
  type AssistantSettingsUpdate,
  sameAssistantSettings,
} from "@fabula/contracts/assistant/settings";
import { toast } from "@fabula/ui/primitives/toaster";
import { noop } from "@tanstack/react-query";
import { useApp } from "../../app/context";
import { assistantSettingsQuery } from "../../shared/assistant-settings";
import { useOperation } from "../../shared/use-operation";

const notSaved = "Could not save the assistant settings. Try again.";

export function useSaveAssistant() {
  const { orpc, queryClient } = useApp();
  const query = assistantSettingsQuery(orpc);

  return useOperation({
    send: async (update: AssistantSettingsUpdate, operationId) => {
      try {
        const current = await orpc.assistant.saveSettings.call({
          ...update,
          operationId,
        });
        queryClient.setQueryData(query.queryKey, current);

        if (sameAssistantSettings(current, update.settings)) {
          toast.success("Assistant settings saved");
        } else toast.error(notSaved);

        return current;
      } catch (error) {
        toast.error(notSaved);
        await queryClient.query({ ...query, staleTime: 0 }).catch(noop);
        throw error;
      }
    },
    affects: query.queryKey,
  });
}
