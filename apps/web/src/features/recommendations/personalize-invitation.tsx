import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@fabula/ui/primitives/alert";
import { buttonVariants } from "@fabula/ui/variants/button";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles } from "lucide-react";
import { useApp } from "../../app/context";

export function PersonalizeInvitation() {
  const { orpc } = useApp();
  const {
    data: { genres, favorites },
  } = useSuspenseQuery(orpc.preferences.get.queryOptions());

  if (genres.length || favorites.length) return null;

  return (
    <Alert
      variant="info"
      role="region"
      aria-labelledby="personalize-title"
      className="items-center gap-y-1 sm:has-[>svg]:grid-cols-[auto_minmax(0,1fr)_auto] sm:has-[>svg]:gap-x-3"
    >
      <Sparkles aria-hidden="true" />
      <AlertTitle id="personalize-title">
        Personalize your recommendations
      </AlertTitle>
      <AlertDescription>
        Choose a few favorite genres and books in Settings.
      </AlertDescription>
      <Link
        to="/settings"
        search={{ section: "interests" }}
        className={buttonVariants({
          size: "sm",
          className:
            "col-start-2 mt-2 justify-self-start sm:col-start-3 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:self-center",
        })}
      >
        Choose interests
        <ArrowRight aria-hidden="true" data-icon="inline-end" />
      </Link>
    </Alert>
  );
}
