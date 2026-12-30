import { EMAIL_NOT_VERIFIED } from "@fabula/contracts/identity/sign-in-errors";
import { Swap } from "@fabula/ui/components/swap";
import { Button } from "@fabula/ui/primitives/button";
import { useMutation } from "@tanstack/react-query";
import { assertAccepted, authClient } from "../../app/auth-client";
import { BrandMark } from "../../app/brand";
import { GoogleIcon } from "../../shared/google-icon";

export function SignInPanel({
  googleEnabled,
  destination,
  reauthenticate,
  error,
}: {
  googleEnabled: boolean;
  destination: string;
  reauthenticate: boolean;
  error: string | undefined;
}) {
  const signIn = useMutation({
    mutationFn: () => {
      const errorPage = new URL("/login", window.location.origin);
      errorPage.searchParams.set("redirect", destination);

      if (reauthenticate) {
        errorPage.searchParams.set("reauthenticate", "true");
      }

      return assertAccepted(
        authClient.signIn.social({
          provider: "google",
          callbackURL: new URL(destination, window.location.origin).href,
          errorCallbackURL: errorPage.href,
        }),
      );
    },
  });

  return (
    <section
      aria-labelledby="login-title"
      className="relative z-10 flex w-full max-w-lg flex-col items-center gap-7 text-center"
    >
      <div className="flex animate-rise flex-col items-center gap-4 [animation-delay:320ms]">
        <h1
          id="login-title"
          className="flex items-center gap-3 text-5xl font-semibold tracking-tight sm:gap-4 sm:text-7xl"
        >
          <BrandMark className="size-12 sm:size-18" />
          Fabula
        </h1>
        <p className="text-balance text-lg text-muted-foreground">
          {reauthenticate
            ? "Confirm your identity to continue."
            : "Find your next book, without spoilers"}
        </p>
      </div>
      <div className="flex w-full max-w-xs animate-rise flex-col gap-3 [animation-delay:410ms]">
        <Button
          variant="outline"
          size="xl"
          className="w-full"
          disabled={!googleEnabled || signIn.isPending}
          onClick={() => signIn.mutate()}
        >
          <GoogleIcon />
          <Swap
            state={signIn.isPending ? "opening" : "ready"}
            options={{
              ready: reauthenticate
                ? "Verify with Google"
                : "Continue with Google",
              opening: "Opening Google…",
            }}
          />
        </Button>
        {googleEnabled ? null : (
          <p role="status" className="text-xs text-muted-foreground">
            Google sign-in is currently unavailable.
          </p>
        )}
        {signIn.isError || error ? (
          <p role="alert" className="text-xs text-destructive">
            {!signIn.isError && error === EMAIL_NOT_VERIFIED
              ? "Verify the email of this Google account, then try again."
              : "Could not sign in with Google. Try again."}
          </p>
        ) : null}
      </div>
    </section>
  );
}
