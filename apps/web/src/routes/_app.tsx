import { noop } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { requireReader } from "../app/require-reader";
import { Loading, Missing } from "../app/route-states";
import { Shell } from "../app/shell";
import { assistantSettingsQuery } from "../shared/assistant-settings";

export const Route = createFileRoute("/_app")({
  beforeLoad: ({ context, location }) => requireReader(context, location),
  loader: async ({ context: { orpc, queryClient } }) => {
    const settings = queryClient
      .query(assistantSettingsQuery(orpc))
      .catch(noop);

    if (import.meta.env.SSR) await settings;
  },
  component: Shell,
  notFoundComponent: Missing,
  pendingComponent: Loading,
});
