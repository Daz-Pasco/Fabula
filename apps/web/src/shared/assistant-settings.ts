import { defaultAssistantSettings } from "@fabula/contracts/assistant/settings";
import { useQuery } from "@tanstack/react-query";
import { useApp } from "../app/context";
import type { AppOrpc } from "../app/rpc";

export function assistantSettingsQuery(orpc: AppOrpc) {
  return orpc.assistant.settings.queryOptions({ staleTime: "static" });
}

export function useAssistantSettings() {
  const { orpc } = useApp();
  const { data } = useQuery(assistantSettingsQuery(orpc));

  return data ?? defaultAssistantSettings;
}
