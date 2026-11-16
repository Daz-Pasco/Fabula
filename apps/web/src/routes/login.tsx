import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { z } from "zod";
import { pageTitle } from "../app/page-title";
import { loadSession } from "../app/session";
import { ThemeToggle } from "../app/theme-toggle";
import { ScatteredBooks } from "../features/identity/scattered-books";
import { SignInPanel } from "../features/identity/sign-in-panel";
import { clearExpiredJournals } from "../features/reader/position/position-journal";
import { safeRedirect } from "../shared/safe-redirect";

const loginSearchSchema = z.object({
  reauthenticate: z.literal(true).optional().catch(undefined),
  error: z.string().optional().catch(undefined),
  redirect: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/login")({
  validateSearch: loginSearchSchema,
  beforeLoad: async ({ context, search }) => {
    const session = await loadSession(context);

    if (!search.reauthenticate && session) {
      throw redirect({ href: safeRedirect(search.redirect) });
    }

    return { currentSessionId: session?.id };
  },
  loader: ({ context }) => context.orpc.identity.status.call(),
  head: () => pageTitle("Sign in"),
  component: LoginPage,
});

function LoginPage() {
  const { googleEnabled } = Route.useLoaderData();
  const search = Route.useSearch();

  const { currentSessionId } = Route.useRouteContext();
  useEffect(() => clearExpiredJournals(currentSessionId), [currentSessionId]);

  return (
    <div className="relative flex min-h-svh flex-col overflow-hidden bg-background text-foreground">
      <header className="flex justify-end px-6 py-5">
        <ThemeToggle />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-6 pt-10 pb-28">
        <SignInPanel
          googleEnabled={googleEnabled}
          destination={safeRedirect(search.redirect)}
          reauthenticate={search.reauthenticate ?? false}
          error={search.error}
        />
        <ScatteredBooks />
      </main>
    </div>
  );
}
