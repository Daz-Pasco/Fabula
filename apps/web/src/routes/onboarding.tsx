import { neverSaved } from "@fabula/contracts/preferences";
import {
  createFileRoute,
  redirect,
  stripSearchParams,
} from "@tanstack/react-router";
import { pageTitle } from "../app/page-title";
import { Loading } from "../app/route-states";
import { requireSession } from "../app/session";
import { OnboardingFlow } from "../features/onboarding/onboarding-flow";
import { onboardingSearchSchema } from "../features/onboarding/onboarding-search";
import { safeRedirect } from "../shared/safe-redirect";

export const Route = createFileRoute("/onboarding")({
  validateSearch: onboardingSearchSchema,
  search: { middlewares: [stripSearchParams({ step: "genres" })] },
  beforeLoad: async ({ context, location, search }) => {
    await requireSession(context, location);

    const { orpc, queryClient } = context;
    const preferences = await queryClient.query(
      orpc.preferences.get.queryOptions({ staleTime: "static" }),
    );

    if (!neverSaved(preferences)) {
      throw redirect({ href: safeRedirect(search.redirect) });
    }
  },
  loader: async ({ context: { orpc, queryClient } }) => {
    await queryClient.query(
      orpc.catalog.genres.queryOptions({ staleTime: "static" }),
    );
  },
  head: () => pageTitle("Set up your account"),
  component: OnboardingPage,
  pendingComponent: Loading,
});

function OnboardingPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <OnboardingFlow
      step={search.step}
      onStepChange={(step) =>
        navigate({
          search: (current) => ({ ...current, step }),
          viewTransition: { types: ["layout"] },
        })
      }
      onDone={() => navigate({ href: safeRedirect(search.redirect) })}
    />
  );
}
